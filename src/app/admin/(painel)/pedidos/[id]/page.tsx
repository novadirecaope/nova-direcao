import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, MessageCircle, Phone, User } from "lucide-react";
import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { formatOrderNumber, formatPrice, onlyDigits } from "@/lib/utils";
import { STATUS_LABEL, STATUS_TONE } from "@/features/orders/status";
import { whatsappLink } from "@/lib/whatsapp";
import { PageHeader } from "@/components/admin/page-header";
import { Card, Badge } from "@/components/ui/card";
import { OrderStatusForm } from "@/components/admin/orders/status-form";

export const metadata = { title: "Pedido" };
const fmt = (d: Date) => d.toLocaleString("pt-BR", { timeZone: "America/Recife", dateStyle: "short", timeStyle: "short" });

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("orders.view");
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: true, history: { orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } } },
  });
  if (!order) notFound();
  const phone = order.customerPhone ? onlyDigits(order.customerPhone) : "";

  return (
    <>
      <Link href="/admin/pedidos" className="mb-3 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-navy-900"><ChevronLeft className="size-4" /> Pedidos</Link>
      <PageHeader title={`Pedido ${formatOrderNumber(order.number)}`} description={`Recebido em ${fmt(order.createdAt)} · origem: ${order.channel ?? "direto"}${order.utmCampaign ? ` · campanha ${order.utmCampaign}` : ""}`} actions={<Badge tone={STATUS_TONE[order.status]} className="text-sm">{STATUS_LABEL[order.status]}</Badge>} />

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <p className="font-semibold text-navy-900">{it.productName}</p>
                    <p className="text-xs text-ink-soft">Cód. {it.productCode} · {it.quantity} × {formatPrice(it.unitPriceCents)}</p>
                    {it.notes ? <p className="mt-1 text-sm text-ink-soft">Obs.: {it.notes}</p> : null}
                  </div>
                  <p className="shrink-0 font-semibold">{it.unitPriceCents == null ? "Sob consulta" : formatPrice(it.subtotalCents)}</p>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line bg-surface p-4">
              <span className="font-semibold">Total estimado{order.hasPriceOnRequest ? " (+ itens sob consulta)" : ""}</span>
              <span className="font-display text-2xl font-bold text-navy-900">{formatPrice(order.estimatedTotalCents)}</span>
            </div>
            {order.confirmedSaleCents != null ? (
              <div className="flex items-center justify-between border-t border-line p-4">
                <span className="font-semibold text-cta">Venda confirmada{order.saleConfirmedAt ? ` em ${fmt(order.saleConfirmedAt)}` : ""}</span>
                <span className="font-display text-2xl font-bold text-cta">{formatPrice(order.confirmedSaleCents)}</span>
              </div>
            ) : null}
          </Card>

          {order.notes ? (
            <Card className="p-5"><h2 className="font-sans text-sm font-semibold">Observações do cliente</h2><p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{order.notes}</p></Card>
          ) : null}

          <Card className="p-5">
            <h2 className="font-sans text-sm font-semibold">Histórico</h2>
            <ol className="mt-4 space-y-4 border-l-2 border-line pl-5">
              {order.history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-white bg-navy-900" />
                  <p className="text-sm font-medium text-navy-900">{STATUS_LABEL[h.toStatus]}</p>
                  <p className="text-xs text-ink-soft">{fmt(h.createdAt)} · {h.user?.name ?? "Site"}</p>
                  {h.note ? <p className="mt-1 text-sm text-ink-soft">{h.note}</p> : null}
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-5 xl:sticky xl:top-6 xl:self-start">
          <Card className="p-5">
            <h2 className="mb-4 font-sans text-sm font-semibold">Atendimento</h2>
            <OrderStatusForm orderId={order.id} status={order.status} confirmedSale={order.confirmedSaleCents != null ? (order.confirmedSaleCents / 100).toFixed(2).replace(".", ",") : ""} />
          </Card>
          <Card className="space-y-3 p-5 text-sm">
            <h2 className="font-sans text-sm font-semibold">Cliente</h2>
            {order.customerName || phone ? (
              <>
                {order.customerName ? <p className="flex items-center gap-2"><User className="size-4 text-ink-soft" /> {order.customerName}</p> : null}
                {phone ? <p className="flex items-center gap-2"><Phone className="size-4 text-ink-soft" /> {order.customerPhone}</p> : null}
                {phone.length >= 10 ? (
                  <a href={whatsappLink(phone.length <= 11 ? `55${phone}` : phone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-cta"><MessageCircle className="size-4" /> Abrir conversa</a>
                ) : null}
              </>
            ) : (
              <p className="text-ink-soft">O cliente não informou nome nem telefone. A identificação acontece na conversa do WhatsApp.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
