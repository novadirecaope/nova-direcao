import { formatOrderNumber, formatPrice } from "@/lib/utils";

export type OrderMessageInput = {
  number: number;
  items: { productName: string; productCode: string; quantity: number; unitPriceCents: number | null; subtotalCents: number; notes?: string | null }[];
  estimatedTotalCents: number;
  hasPriceOnRequest: boolean;
  notes?: string | null;
  customerName?: string | null;
  referenceUrl?: string | null;
};

/** Monta o texto enviado ao WhatsApp da Nova Direção. */
export function buildOrderMessage(o: OrderMessageInput) {
  const lines: string[] = [];
  lines.push("Olá! Gostaria de realizar um pedido na Nova Direção.");
  lines.push("");
  lines.push(`*PEDIDO Nº ${formatOrderNumber(o.number)}*`);
  if (o.customerName) lines.push(`Cliente: ${o.customerName}`);
  lines.push("");
  lines.push("*PRODUTOS:*");
  for (const it of o.items) {
    const price =
      it.unitPriceCents == null
        ? "Preço sob consulta"
        : `${formatPrice(it.unitPriceCents)} un. — Subtotal ${formatPrice(it.subtotalCents)}`;
    lines.push(`• ${it.productName} — Cód. ${it.productCode} — Qtd: ${it.quantity} — ${price}`);
    if (it.notes) lines.push(`   Obs.: ${it.notes}`);
  }
  lines.push("");
  lines.push(`*TOTAL ESTIMADO: ${formatPrice(o.estimatedTotalCents)}*${o.hasPriceOnRequest ? " (+ itens sob consulta)" : ""}`);
  if (o.notes) {
    lines.push("");
    lines.push(`Observações: ${o.notes}`);
  }
  if (o.referenceUrl) {
    lines.push("");
    lines.push(`Resumo do pedido: ${o.referenceUrl}`);
  }
  lines.push("");
  lines.push("Gostaria de dar continuidade ao atendimento.");
  return lines.join("\n");
}
