import { NextResponse, type NextRequest } from "next/server";
import { cronAuthorized } from "@/server/cron";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

/**
 * Retenção de dados (LGPD): eventos de navegação e visitas com mais de 25 meses são apagados
 * (permite comparar com o ano anterior). Pedidos não são apagados. Carrinhos sem pedido também saem.
 */
export async function GET(req: NextRequest) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - 25);
  const [events, carts, sessions, visitors, verifications] = await db.$transaction([
    db.event.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    db.cart.deleteMany({ where: { createdAt: { lt: cutoff }, order: null } }),
    db.visitSession.deleteMany({ where: { startedAt: { lt: cutoff } } }),
    db.visitor.deleteMany({ where: { lastSeenAt: { lt: cutoff } } }),
    db.verification.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
  ]);
  return NextResponse.json({ events: events.count, carts: carts.count, sessions: sessions.count, visitors: visitors.count, verifications: verifications.count });
}
