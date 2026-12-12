import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/server/db";
import { getSetting } from "@/features/content/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { buildOrderMessage } from "./message";
import type { CreateOrderInput } from "./schemas";

export class OrderError extends Error {}

/**
 * Cria o pedido ANTES do redirecionamento ao WhatsApp.
 * Preços, nomes e códigos vêm sempre do banco (nunca do navegador).
 */
export async function createOrder(input: CreateOrderInput) {
  const merged = new Map<string, { quantity: number; notes: string | null }>();
  for (const it of input.items) {
    const prev = merged.get(it.productId);
    merged.set(it.productId, { quantity: Math.min(999, (prev?.quantity ?? 0) + it.quantity), notes: it.notes ?? prev?.notes ?? null });
  }

  const products = await db.product.findMany({
    where: { id: { in: [...merged.keys()] }, active: true, category: { active: true } },
    select: { id: true, name: true, code: true, slug: true, priceCents: true },
  });
  if (products.length === 0) throw new OrderError("Os produtos do carrinho não estão mais disponíveis.");
  const removed = merged.size - products.length;

  const items = products.map((p) => {
    const { quantity, notes } = merged.get(p.id)!;
    return {
      productId: p.id,
      productName: p.name,
      productCode: p.code,
      productSlug: p.slug,
      unitPriceCents: p.priceCents,
      quantity,
      subtotalCents: (p.priceCents ?? 0) * quantity,
      notes,
    };
  });
  const estimatedTotalCents = items.reduce((s, i) => s + i.subtotalCents, 0);
  const hasPriceOnRequest = items.some((i) => i.unitPriceCents == null);
  const contact = await getSetting("contact");
  const publicToken = randomBytes(12).toString("base64url");

  // Só aceita ids de visitante/sessão/carrinho que existam (vindos do rastreamento consentido)
  const [session, cart] = await Promise.all([
    input.sessionId ? db.visitSession.findUnique({ where: { id: input.sessionId }, select: { id: true, visitorId: true, channel: true, utmSource: true, utmMedium: true, utmCampaign: true } }) : null,
    input.cartId ? db.cart.findUnique({ where: { id: input.cartId }, select: { id: true, status: true, order: { select: { id: true } } } }) : null,
  ]);
  const cartId = cart && !cart.order ? cart.id : null;

  const order = await db.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        publicToken,
        cartId,
        visitorId: session?.visitorId ?? null,
        sessionId: session?.id ?? null,
        estimatedTotalCents,
        hasPriceOnRequest,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        notes: input.notes,
        channel: session?.channel ?? input.channel ?? "direto",
        utmSource: session?.utmSource ?? input.utmSource,
        utmMedium: session?.utmMedium ?? input.utmMedium,
        utmCampaign: session?.utmCampaign ?? input.utmCampaign,
        whatsappNumber: contact.whatsapp,
        items: { create: items },
        history: { create: { toStatus: "NOVO", note: "Pedido gerado pelo site" } },
      },
    });
    if (cartId) await tx.cart.update({ where: { id: cartId }, data: { status: "CONVERTIDO", lastActivityAt: new Date() } });
    return created;
  });

  const siteUrl = (contact.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const referenceUrl = siteUrl && !siteUrl.includes("localhost") ? `${siteUrl}/pedido/${publicToken}` : null;
  const message = buildOrderMessage({
    number: order.number,
    items,
    estimatedTotalCents,
    hasPriceOnRequest,
    notes: input.notes,
    customerName: input.customerName,
    referenceUrl,
  });

  return { order, removed, message, whatsappUrl: whatsappLink(contact.whatsapp, message) };
}
