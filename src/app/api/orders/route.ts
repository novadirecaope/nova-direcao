import { NextResponse, type NextRequest } from "next/server";
import { createOrderSchema } from "@/features/orders/schemas";
import { createOrder, OrderError } from "@/features/orders/service";
import { recordServerEvent } from "@/features/analytics/server";
import { rateLimit } from "@/server/rate-limit";
import { formatOrderNumber } from "@/lib/utils";

export async function POST(req: NextRequest) {
  if (!(await rateLimit("orders", 8, 10 * 60 * 1000))) {
    return NextResponse.json({ error: "Muitos pedidos em sequência. Aguarde alguns minutos ou fale conosco pelo WhatsApp." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos." }, { status: 400 });
  }
  const input = parsed.data;
  // Honeypot preenchido ou envio rápido demais (< 1,5 s desde a abertura do carrinho) = robô
  if (input.website || (input.startedAt && Date.now() - input.startedAt < 1500)) {
    return NextResponse.json({ error: "Não foi possível registrar o pedido." }, { status: 400 });
  }

  try {
    const { order, removed, whatsappUrl, message } = await createOrder(input);
    if (order.sessionId) {
      await recordServerEvent({ sessionId: order.sessionId, type: "order_sent", valueCents: order.estimatedTotalCents, dedupeKey: `order_sent:${order.id}`, metadata: { orderId: order.id } });
    }
    return NextResponse.json({
      number: formatOrderNumber(order.number),
      token: order.publicToken,
      whatsappUrl,
      message,
      removed,
    });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[orders] erro ao criar pedido", e);
    return NextResponse.json({ error: "Erro ao registrar o pedido. Tente novamente." }, { status: 500 });
  }
}
