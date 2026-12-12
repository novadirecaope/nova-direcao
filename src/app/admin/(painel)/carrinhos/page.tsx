import { requirePermission } from "@/server/permissions";
import { PageHeader } from "@/components/admin/page-header";
import { PeriodFilter } from "@/components/admin/analytics/period-filter";
import { KpiCard } from "@/components/admin/analytics/kpi-card";
import { BarList, Panel } from "@/components/admin/analytics/bar-list";
import { Pagination } from "@/components/admin/pagination";
import { readFilters, rangeText } from "@/features/analytics/periods";
import { abandonedCarts } from "@/features/analytics/metrics";
import { CHANNEL_LABEL } from "@/features/analytics/channel";
import { formatPrice } from "@/lib/utils";
import { TIMEZONE } from "@/lib/dates";

export const metadata = { title: "Carrinhos abandonados" };
const PAGE_SIZE = 20;

const dt = (d: Date) => d.toLocaleString("pt-BR", { timeZone: TIMEZONE, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function AbandonedCartsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission("analytics.view");
  const sp = await searchParams;
  const { range, de, ate } = readFilters(sp);
  const page = Math.max(1, Number(sp.pagina) || 1);
  const data = await abandonedCarts({ start: range.start, end: range.end }, page, PAGE_SIZE);

  return (
    <>
      <PageHeader
        title="Carrinhos abandonados"
        description={`${range.label} · ${rangeText(range)}. Carrinhos com itens, sem pedido e sem atividade há mais de ${data.abandonmentHours} h. Os visitantes são anônimos: não há nome, telefone ou e-mail.`}
      />
      <PeriodFilter period={range.key} de={de} ate={ate} showGranularity={false} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Carrinhos com itens" value={data.created} />
        <KpiCard label="Carrinhos abandonados" value={data.total} />
        <KpiCard label="Taxa de abandono" value={data.rate} format="percent" />
        <KpiCard label="Valor potencial abandonado" value={data.value} format="money" hint="Soma dos itens com preço; itens sob consulta não entram." />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="Produtos mais abandonados" className="xl:col-span-1">
          <BarList color="bg-amber-500" items={data.topProducts.map((p) => ({ label: p.name, sub: p.code, value: p.carts, display: `${p.carts} carrinho(s)`, extra: `${p.quantity} un.` }))} empty="Nenhum carrinho abandonado no período." />
        </Panel>
        <Panel title="Lista de carrinhos" className="xl:col-span-2" description="Identificador anônimo da visita, produtos e última atividade.">
          {data.carts.length ? (
            <ul className="divide-y divide-line">
              {data.carts.map((c) => (
                <li key={c.id} className="py-3 first:pt-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs text-ink-soft">
                      Visita <code className="rounded bg-surface px-1">{(c.sessionId ?? c.id).slice(0, 8)}</code> · {CHANNEL_LABEL[c.channel ?? "direto"] ?? c.channel ?? "Direto"}
                    </p>
                    <p className="text-sm font-bold tabular-nums text-ink">{formatPrice(c.totalCents || null)}</p>
                  </div>
                  <ul className="mt-1 space-y-0.5 text-sm">
                    {c.items.map((i) => (
                      <li key={i.code} className="flex justify-between gap-3">
                        <span className="min-w-0 truncate">
                          {i.quantity}× {i.name} <span className="text-xs text-ink-soft">{i.code}</span>
                        </span>
                        <span className="shrink-0 text-xs text-ink-soft tabular-nums">{formatPrice(i.unitPriceCents)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-xs text-ink-soft">
                    Criado em {dt(c.createdAt)} · última atividade {dt(c.lastActivityAt)} · {c.quantity} item(ns)
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-ink-soft">Nenhum carrinho abandonado no período.</p>
          )}
          <Pagination page={page} totalPages={Math.ceil(data.total / PAGE_SIZE)} basePath="/admin/carrinhos" params={{ periodo: range.key, de, ate }} />
        </Panel>
      </div>
    </>
  );
}
