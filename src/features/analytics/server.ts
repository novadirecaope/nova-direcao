import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

/** Grava um evento gerado pelo servidor (ex.: pedido enviado), ignorando duplicados. */
export async function recordServerEvent(e: {
  sessionId: string;
  type: string;
  valueCents?: number;
  productId?: string;
  dedupeKey: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.event.create({
      data: {
        sessionId: e.sessionId,
        type: e.type,
        valueCents: e.valueCents,
        productId: e.productId,
        dedupeKey: e.dedupeKey,
        metadata: e.metadata as Prisma.InputJsonValue | undefined,
      },
    });
  } catch {
    /* duplicado ou sessão inexistente: ignora */
  }
}
