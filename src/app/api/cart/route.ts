import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSessionCookie } from "better-auth/cookies";
import { db } from "@/server/db";
import { rateLimit } from "@/server/rate-limit";
import { BOT_UA } from "@/features/analytics/events";

const id = z.string().regex(/^[0-9a-f-]{36}$/i);
const schema = z.object({
  cartId: z.string().max(40).optional().nullable(),
  visitorId: id,
  sessionId: id,
  items: z.array(z.object({ productId: z.string().max(40), quantity: z.number().int().min(1).max(999) })).max(60),
});

/** Espelha o carrinho do navegador no banco (somente com consentimento de análise) para o relatório de abandono. */
export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT_UA.test(ua) || getSessionCookie(req)) return NextResponse.json({ cartId: null });
  if (!(await rateLimit("cart", 60, 60_000))) return NextResponse.json({ error: "limite" }, { status: 429 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "inválido" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "inválido" }, { status: 400 });
  const { cartId, visitorId, sessionId, items } = parsed.data;

  const session = await db.visitSession.findUnique({ where: { id: sessionId }, select: { visitorId: true, channel: true } });
  if (!session || session.visitorId !== visitorId) return NextResponse.json({ cartId: null });

  const products = await db.product.findMany({ where: { id: { in: items.map((i) => i.productId) }, active: true }, select: { id: true, priceCents: true } });
  const price = new Map(products.map((p) => [p.id, p.priceCents]));
  const lines = items.filter((i) => price.has(i.productId));
  const total = lines.reduce((s, i) => s + (price.get(i.productId) ?? 0) * i.quantity, 0);

  let cart = cartId ? await db.cart.findUnique({ where: { id: cartId }, select: { id: true, status: true, visitorId: true } }) : null;
  if (cart && (cart.status === "CONVERTIDO" || cart.visitorId !== visitorId)) cart = null;

  if (!cart) {
    if (lines.length === 0) return NextResponse.json({ cartId: null });
    const created = await db.cart.create({
      data: {
        visitorId,
        sessionId,
        channel: session.channel,
        totalCents: total,
        items: { create: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, unitPriceCents: price.get(l.productId) ?? null })) },
      },
    });
    return NextResponse.json({ cartId: created.id });
  }

  await db.$transaction([
    db.cartItem.deleteMany({ where: { cartId: cart.id } }),
    db.cart.update({
      where: { id: cart.id },
      data: {
        status: "ATIVO",
        sessionId,
        totalCents: total,
        lastActivityAt: new Date(),
        items: { create: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, unitPriceCents: price.get(l.productId) ?? null })) },
      },
    }),
  ]);
  return NextResponse.json({ cartId: cart.id });
}
