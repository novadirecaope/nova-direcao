import Link from "next/link";
import { requirePermission, can } from "@/server/permissions";
import { db } from "@/server/db";
import { PageHeader } from "@/components/admin/page-header";
import { PeriodFilter } from "@/components/admin/analytics/period-filter";
import { KpiCard } from "@/components/admin/analytics/kpi-card";
import { TrendChart } from "@/components/admin/analytics/trend-chart";
import { BarList, Panel } from "@/components/admin/analytics/bar-list";
import { readFilters, rangeText } from "@/features/analytics/periods";
import { kpis, timeSeries, topProducts, topCategories, topSearches, channels } from "@/features/analytics/metrics";
import { CHANNEL_LABEL } from "@/features/analytics/channel";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requirePermission("dashboard.view");
  const sp = await searchParams;
  const { range, granularity, de, ate } = readFilters(sp);
  const win = { start: range.start, end: range.end };

  const [cur, prev, yoy, series, viewed, added, cats, searches, origins, demoCount] = await Promise.all([
    kpis(win),
    kpis({ start: range.prevStart, end: range.prevEnd }),
    kpis({ start: range.yoyStart, end: range.yoyEnd }),
    timeSeries(win, granularity),
    topProducts(win, "product_view"),
    topProducts(win, "add_to_cart"),
    topCategories(win),
    topSearches(win, 8),
    channels(win),
    db.product.count({ where: { isDemo: true } }),
  ]);

  const k = (key: keyof typeof cur) => ({ value: cur[key], previous: prev[key], yoy: yoy[key] });

  return (
    <>
      <PageHeader title={`Olá, ${user.name.split(" ")[0]}`} description={`${range.label} · ${rangeText(range)}. Números calculados a partir de visitas com consentimento e pedidos reais.`} />
      <PeriodFilter period={range.key} de={de} ate={ate} granularity={granularity} />

      {demoCount > 0 && can(user.role, "catalog.manage") ? (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          O catálogo ainda tem {demoCount} produto(s) de exemplo. <Link href="/admin/produtos?status=exemplo" className="font-semibold underline">Revisar produtos</Link>
        </p>
      ) : null}

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft">Vendas e pedidos</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Pedidos enviados ao WhatsApp" {...k("orders")} hint="Pedidos registrados no site, exceto cancelados." />
        <KpiCard label="Valor potencial" format="money" {...k("potential")} hint="Soma estimada dos pedidos (não é faturamento)." />
        <KpiCard label="Ticket médio estimado" format="money" {...k("avgTicket")} />
        <KpiCard label="Taxa de conversão" format="percent" {...k("conversion")} hint="Pedidos de visitas rastreadas ÷ visitas." />
        <KpiCard label="Vendas confirmadas" {...k("sales")} hint="Pedidos marcados como Venda concluída no período." />
        <KpiCard label="Faturamento confirmado" format="money" {...k("revenue")} hint="Valor real informado pela equipe ao concluir a venda." />
        <KpiCard label="Carrinhos criados" {...k("cartsCreated")} />
        <KpiCard label="Carrinhos abandonados" {...k("cartsAbandoned")} invert />
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-ink-soft">Tráfego e interesse</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Visitantes únicos" {...k("uniqueVisitors")} />
        <KpiCard label="Visitas" {...k("sessions")} />
        <KpiCard label="Páginas visualizadas" {...k("pageViews")} />
        <KpiCard label="Visualizações de produtos" {...k("productViews")} />
        <KpiCard label="Cliques em produtos" {...k("productClicks")} />
        <KpiCard label="Adições ao carrinho" {...k("addToCart")} />
        <KpiCard label="Cliques no WhatsApp" {...k("whatsappClicks")} hint="Botões de WhatsApp do site (fora o envio do pedido)." />
        <KpiCard label="Pesquisas" {...k("searches")} />
      </div>

      <div className="mt-8 grid gap-4 xl:grid-cols-2">
        <Panel title="Visitas e visitantes" description="Evolução no período selecionado.">
          <TrendChart data={series} granularity={granularity} series={[{ key: "sessions", label: "Visitas" }, { key: "visitors", label: "Visitantes únicos" }]} />
        </Panel>
        <Panel title="Pedidos por período" description="Pedidos registrados (exceto cancelados).">
          <TrendChart data={series} granularity={granularity} kind="bar" series={[{ key: "orders", label: "Pedidos" }]} />
        </Panel>
        <Panel title="Valor potencial por período" description="Total estimado dos pedidos.">
          <TrendChart data={series} granularity={granularity} kind="bar" series={[{ key: "potential", label: "Valor potencial", money: true }]} />
        </Panel>
        <Panel title="Cliques no WhatsApp" description="Cliques nos botões de contato do site.">
          <TrendChart data={series} granularity={granularity} kind="bar" series={[{ key: "whatsapp", label: "Cliques" }]} />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Produtos mais visualizados">
          <BarList items={viewed.map((p) => ({ label: p.name, sub: p.code, value: p.count }))} />
        </Panel>
        <Panel title="Produtos mais adicionados ao carrinho">
          <BarList items={added.map((p) => ({ label: p.name, sub: p.code, value: p.count }))} />
        </Panel>
        <Panel title="Categorias mais acessadas">
          <BarList items={cats.map((c) => ({ label: c.name, value: c.count }))} />
        </Panel>
        <Panel title="Termos mais pesquisados" action={can(user.role, "analytics.view") ? <Link href={`/admin/analytics?${new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string") as [string, string][]).toString()}`} className="text-xs font-semibold text-navy-700 hover:underline">Ver análise</Link> : null}>
          <BarList items={searches.map((s) => ({ label: s.term, value: s.count, extra: s.noResults ? `${s.noResults} sem resultado` : undefined }))} />
        </Panel>
        <Panel title="Origem das visitas">
          <BarList items={origins.filter((o) => o.sessions > 0).map((o) => ({ label: CHANNEL_LABEL[o.channel] ?? o.channel, value: o.sessions, extra: o.orders ? `${o.orders} pedido(s)` : undefined }))} />
        </Panel>
      </div>
    </>
  );
}
