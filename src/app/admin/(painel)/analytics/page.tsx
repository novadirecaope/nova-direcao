import { requirePermission } from "@/server/permissions";
import { PageHeader } from "@/components/admin/page-header";
import { PeriodFilter } from "@/components/admin/analytics/period-filter";
import { BarList, Panel } from "@/components/admin/analytics/bar-list";
import { Funnel } from "@/components/admin/analytics/funnel";
import { readFilters, rangeText } from "@/features/analytics/periods";
import { channels, eventCounts, funnel, topOrderedProducts, topProducts, topSearches, zeroResultSearches } from "@/features/analytics/metrics";
import { CHANNEL_LABEL } from "@/features/analytics/channel";
import { EVENT_LABEL, type EventType } from "@/features/analytics/events";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission("analytics.view");
  const sp = await searchParams;
  const { range, de, ate } = readFilters(sp);
  const win = { start: range.start, end: range.end };

  const [steps, events, searches, zero, origins, clicked, ordered] = await Promise.all([
    funnel(win),
    eventCounts(win),
    topSearches(win, 15),
    zeroResultSearches(win, 10),
    channels(win),
    topProducts(win, "product_click", 10),
    topOrderedProducts(win, 10),
  ]);

  return (
    <>
      <PageHeader title="Analytics" description={`${range.label} · ${rangeText(range)}. Só entram visitas de quem aceitou os cookies de estatística.`} />
      <PeriodFilter period={range.key} de={de} ate={ate} showGranularity={false} />

      <div className="grid gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-3" title="Funil de conversão" description="Visitas distintas que chegaram a cada etapa. Pedidos e vendas contam só visitas rastreadas, para manter a mesma base.">
          <Funnel steps={steps} />
        </Panel>
        <Panel className="xl:col-span-2" title="Eventos registrados" description="Total por tipo, já sem duplicidades.">
          {events.length ? (
            <table className="w-full text-sm">
              <tbody>
                {events.map((e) => (
                  <tr key={e.type} className="border-t border-line first:border-0">
                    <td className="py-2 text-ink">{EVENT_LABEL[e.type as EventType] ?? e.type}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{e.count.toLocaleString("pt-BR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-8 text-center text-sm text-ink-soft">Ainda não há eventos neste período.</p>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Origem das visitas" description="Canal identificado pela referência ou pelos parâmetros UTM do link.">
          {origins.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead className="text-left text-xs text-ink-soft">
                  <tr>
                    <th className="pb-2 font-medium">Canal</th>
                    <th className="pb-2 text-right font-medium">Visitas</th>
                    <th className="pb-2 text-right font-medium">Pedidos</th>
                    <th className="pb-2 text-right font-medium" title="Pedidos de visitas rastreadas ÷ visitas do canal">Conversão</th>
                    <th className="pb-2 text-right font-medium">Valor potencial</th>
                  </tr>
                </thead>
                <tbody>
                  {origins.map((o) => (
                    <tr key={o.channel} className="border-t border-line">
                      <td className="py-2">{CHANNEL_LABEL[o.channel] ?? o.channel}</td>
                      <td className="py-2 text-right tabular-nums">{o.sessions.toLocaleString("pt-BR")}</td>
                      <td className="py-2 text-right tabular-nums">{o.orders.toLocaleString("pt-BR")}</td>
                      <td className="py-2 text-right tabular-nums">{o.sessions ? `${((o.trackedOrders / o.sessions) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—"}</td>
                      <td className="py-2 text-right tabular-nums">{formatPrice(o.potential)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-ink-soft">Ainda não há visitas neste período.</p>
          )}
        </Panel>
        <Panel title="Termos mais pesquisados">
          <BarList items={searches.map((s) => ({ label: s.term, value: s.count, extra: s.noResults ? `${s.noResults} sem resultado` : undefined }))} />
        </Panel>
        <Panel title="Pesquisas sem resultado" description="Oportunidades: itens procurados que o catálogo não mostrou.">
          <BarList color="bg-amber-500" items={zero.map((s) => ({ label: s.term, value: s.count }))} empty="Nenhuma pesquisa sem resultado no período." />
        </Panel>
        <Panel title="Produtos mais clicados" description="Cliques em cards de produto nas listagens.">
          <BarList items={clicked.map((p) => ({ label: p.name, sub: p.code, value: p.count }))} />
        </Panel>
        <Panel title="Produtos mais solicitados" description="Quantidade pedida em pedidos não cancelados.">
          <BarList color="bg-[#16a34a]" items={ordered.map((p) => ({ label: p.name, sub: p.code, value: p.quantity, display: `${p.quantity.toLocaleString("pt-BR")} un.`, extra: `${p.orders} pedido(s)` }))} />
        </Panel>
      </div>
    </>
  );
}
