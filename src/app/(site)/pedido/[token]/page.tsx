import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { formatOrderNumber, formatPrice } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Resumo do pedido", robots: { index: false, follow: false } };

/** Resumo somente leitura, acessível pelo link enviado no WhatsApp (token aleatório, sem dados pessoais). */
export default async function OrderSummaryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(token)) notFound();
  const order = await db.order.findUnique({ where: { publicToken: token }, include: { items: true } });
  if (!order) notFound();

  return (
    <>
      <PageHero title={`Pedido ${formatOrderNumber(order.number)}`} text={`Solicitado em ${order.createdAt.toLocaleString("pt-BR", { timeZone: "America/Recife", dateStyle: "long", timeStyle: "short" })}`} crumbs={[{ label: "Pedido" }]} />
      <div className="container-site py-12">
        <div className="mx-auto max-w-3xl rounded-3xl border border-line bg-white p-6 sm:p-8">
          <ul className="divide-y divide-line">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <Link href={`/produtos/${it.productSlug}`} className="font-semibold text-navy-900 hover:underline">{it.productName}</Link>
                  <p className="text-xs text-ink-soft">Cód. {it.productCode} · {it.quantity} × {formatPrice(it.unitPriceCents)}</p>
                  {it.notes ? <p className="mt-1 text-xs text-ink-soft">Obs.: {it.notes}</p> : null}
                </div>
                <p className="shrink-0 font-semibold">{it.unitPriceCents == null ? "Sob consulta" : formatPrice(it.subtotalCents)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <span className="font-semibold">Total estimado</span>
            <span className="font-display text-2xl font-bold text-navy-900">{formatPrice(order.estimatedTotalCents)}</span>
          </div>
          <p className="mt-4 text-xs text-ink-soft">Valores de referência no momento do pedido. Este resumo não é comprovante de compra; a venda é confirmada pela equipe Nova Direção.</p>
        </div>
      </div>
    </>
  );
}
