"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { requirePermission } from "@/server/permissions";
import { audit } from "@/server/audit";
import { parsePriceToCents } from "@/features/catalog/schemas";
import type { ActionResult } from "@/lib/action-result";
import { ORDER_STATUSES } from "./status";

const schema = z.object({
  orderId: z.string().min(1),
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(500).optional(),
  saleValue: z.string().optional(),
});

/**
 * Altera o status do pedido. "Venda concluída" exige o valor real da venda,
 * para que o faturamento nunca seja inferido automaticamente do valor estimado.
 */
export async function updateOrderStatus(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("orders.update");
  const parsed = schema.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
    note: formData.get("note") ?? undefined,
    saleValue: formData.get("saleValue") ?? undefined,
  });
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  const { orderId, status, note } = parsed.data;

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Pedido não encontrado." };

  let confirmedSaleCents: number | null | undefined = undefined;
  if (status === "VENDA_CONCLUIDA") {
    const cents = parsePriceToCents(parsed.data.saleValue);
    if (cents == null || Number.isNaN(cents) || cents <= 0) {
      return { ok: false, error: "Informe o valor real da venda.", fieldErrors: { saleValue: "Obrigatório para concluir a venda" } };
    }
    confirmedSaleCents = cents;
  } else if (order.status === "VENDA_CONCLUIDA") {
    confirmedSaleCents = null; // saiu de "concluída": remove o faturamento
  }

  if (status === order.status && confirmedSaleCents === undefined && !note) return { ok: true };

  await db.$transaction([
    db.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(confirmedSaleCents !== undefined
          ? { confirmedSaleCents, saleConfirmedAt: confirmedSaleCents ? (order.saleConfirmedAt ?? new Date()) : null }
          : {}),
      },
    }),
    db.orderStatusHistory.create({
      data: { orderId, fromStatus: order.status, toStatus: status, userId: user.id, note: note || null },
    }),
  ]);
  await audit({
    userId: user.id,
    action: "order.status",
    entity: "Order",
    entityId: orderId,
    before: { status: order.status, confirmedSaleCents: order.confirmedSaleCents },
    after: { status, confirmedSaleCents: confirmedSaleCents ?? order.confirmedSaleCents },
  });
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath("/admin");
  return { ok: true, message: "Status atualizado." };
}
