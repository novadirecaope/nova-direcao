import "server-only";
import { db } from "@/server/db";
import { TIMEZONE } from "@/lib/dates";
import { formatOrderNumber } from "@/lib/utils";
import { STATUS_LABEL } from "@/features/orders/status";
import { CHANNEL_LABEL } from "@/features/analytics/channel";
import { abandonedCarts, timeSeries, topOrderedProducts, topProducts } from "@/features/analytics/metrics";
import type { Range } from "@/features/analytics/periods";

export type ColType = "text" | "number" | "money" | "percent" | "date";
export type Column = { key: string; label: string; type?: ColType };
export type Report = { title: string; description: string; columns: Column[]; rows: Record<string, string | number | Date | null>[]; personalData?: boolean };

export const REPORTS = [
  ["pedidos", "Pedidos", "Todos os pedidos enviados pelo site no período."],
  ["vendas", "Vendas confirmadas", "Pedidos concluídos, com o valor real informado pela equipe."],
  ["mais-vistos", "Produtos mais visualizados", "Visualizações de páginas de produto."],
  ["mais-solicitados", "Produtos mais solicitados", "Quantidade pedida por produto (pedidos não cancelados)."],
  ["carrinhos-abandonados", "Carrinhos abandonados", "Carrinhos anônimos com itens que não viraram pedido."],
  ["mensal", "Resumo mensal", "Visitas, pedidos e vendas mês a mês, com crescimento."],
  ["anual", "Resumo anual", "Visitas, pedidos e vendas ano a ano, com crescimento."],
] as const;
export type ReportType = (typeof REPORTS)[number][0];

const grow = (cur: number, prev: number | undefined) => (prev ? (cur - prev) / prev : null);
const ym = (iso: string) => { const [y, m] = iso.split("-"); return `${m}/${y}`; };

export async function buildReport(type: ReportType, range: Range): Promise<Report> {
  const win = { start: range.start, end: range.end };
  const meta = REPORTS.find((r) => r[0] === type)!;
  const base = { title: meta[1], description: meta[2] };

  switch (type) {
    case "pedidos": {
      const orders = await db.order.findMany({
        where: { createdAt: { gte: win.start, lt: win.end } },
        orderBy: { number: "asc" },
        include: { items: { select: { quantity: true } } },
        take: 20_000,
      });
      return {
        ...base,
        personalData: true,
        columns: [
          { key: "numero", label: "Pedido" }, { key: "data", label: "Data", type: "date" }, { key: "status", label: "Status" },
          { key: "cliente", label: "Cliente" }, { key: "telefone", label: "Telefone" }, { key: "itens", label: "Itens", type: "number" },
          { key: "estimado", label: "Total estimado", type: "money" }, { key: "sobConsulta", label: "Itens sob consulta" },
          { key: "confirmado", label: "Venda confirmada", type: "money" }, { key: "canal", label: "Origem" },
        ],
        rows: orders.map((o) => ({
          numero: formatOrderNumber(o.number), data: o.createdAt, status: STATUS_LABEL[o.status], cliente: o.customerName ?? "", telefone: o.customerPhone ?? "",
          itens: o.items.reduce((s, i) => s + i.quantity, 0), estimado: o.estimatedTotalCents, sobConsulta: o.hasPriceOnRequest ? "Sim" : "Não",
          confirmado: o.confirmedSaleCents, canal: CHANNEL_LABEL[o.channel ?? "direto"] ?? o.channel ?? "",
        })),
      };
    }
    case "vendas": {
      const orders = await db.order.findMany({ where: { status: "VENDA_CONCLUIDA", saleConfirmedAt: { gte: win.start, lt: win.end } }, orderBy: { saleConfirmedAt: "asc" }, take: 20_000 });
      return {
        ...base,
        personalData: true,
        columns: [
          { key: "numero", label: "Pedido" }, { key: "pedidoEm", label: "Pedido em", type: "date" }, { key: "vendaEm", label: "Venda confirmada em", type: "date" },
          { key: "cliente", label: "Cliente" }, { key: "estimado", label: "Total estimado", type: "money" }, { key: "valor", label: "Valor da venda", type: "money" }, { key: "canal", label: "Origem" },
        ],
        rows: orders.map((o) => ({
          numero: formatOrderNumber(o.number), pedidoEm: o.createdAt, vendaEm: o.saleConfirmedAt, cliente: o.customerName ?? "",
          estimado: o.estimatedTotalCents, valor: o.confirmedSaleCents, canal: CHANNEL_LABEL[o.channel ?? "direto"] ?? o.channel ?? "",
        })),
      };
    }
    case "mais-vistos": {
      const [views, adds] = await Promise.all([topProducts(win, "product_view", 200), topProducts(win, "add_to_cart", 500)]);
      const addMap = new Map(adds.map((a) => [a.id, a.count]));
      return {
        ...base,
        columns: [{ key: "codigo", label: "Código" }, { key: "produto", label: "Produto" }, { key: "visualizacoes", label: "Visualizações", type: "number" }, { key: "adicoes", label: "Adições ao carrinho", type: "number" }, { key: "taxa", label: "Taxa de adição", type: "percent" }],
        rows: views.map((v) => ({ codigo: v.code, produto: v.name, visualizacoes: v.count, adicoes: addMap.get(v.id) ?? 0, taxa: v.count ? (addMap.get(v.id) ?? 0) / v.count : 0 })),
      };
    }
    case "mais-solicitados": {
      const rows = await topOrderedProducts(win, 500);
      return {
        ...base,
        columns: [{ key: "codigo", label: "Código" }, { key: "produto", label: "Produto" }, { key: "quantidade", label: "Quantidade", type: "number" }, { key: "pedidos", label: "Pedidos", type: "number" }, { key: "valor", label: "Valor estimado", type: "money" }],
        rows: rows.map((r) => ({ codigo: r.code, produto: r.name, quantidade: r.quantity, pedidos: r.orders, valor: r.value })),
      };
    }
    case "carrinhos-abandonados": {
      const data = await abandonedCarts(win, 1, 5_000);
      return {
        ...base,
        columns: [
          { key: "visita", label: "Visita (anônima)" }, { key: "criado", label: "Criado em", type: "date" }, { key: "atividade", label: "Última atividade", type: "date" },
          { key: "produtos", label: "Produtos" }, { key: "quantidade", label: "Quantidade", type: "number" }, { key: "valor", label: "Valor", type: "money" }, { key: "canal", label: "Origem" },
        ],
        rows: data.carts.map((c) => ({
          visita: (c.sessionId ?? c.id).slice(0, 8), criado: c.createdAt, atividade: c.lastActivityAt,
          produtos: c.items.map((i) => `${i.quantity}x ${i.code} ${i.name}`).join(" | "), quantidade: c.quantity, valor: c.totalCents,
          canal: CHANNEL_LABEL[c.channel ?? "direto"] ?? c.channel ?? "",
        })),
      };
    }
    case "mensal":
    case "anual": {
      const g = type === "mensal" ? "month" : "year";
      let w = win;
      if (type === "anual") {
        const first = await db.$queryRaw<{ d: Date | null }[]>`SELECT LEAST((SELECT MIN("createdAt") FROM "Order"), (SELECT MIN("startedAt") FROM "VisitSession")) AS d`;
        const y = (first[0]?.d ?? new Date()).getFullYear();
        w = { start: new Date(`${y}-01-01T00:00:00-03:00`), end: new Date(`${new Date().getFullYear() + 1}-01-01T00:00:00-03:00`) };
      }
      const series = await timeSeries(w, g);
      return {
        ...base,
        columns: [
          { key: "periodo", label: type === "mensal" ? "Mês" : "Ano" }, { key: "visitas", label: "Visitas", type: "number" }, { key: "visitantes", label: "Visitantes únicos", type: "number" },
          { key: "pedidos", label: "Pedidos", type: "number" }, { key: "crescPedidos", label: "Crescimento de pedidos", type: "percent" }, { key: "potencial", label: "Valor potencial", type: "money" },
          { key: "vendas", label: "Vendas confirmadas", type: "number" }, { key: "faturamento", label: "Faturamento confirmado", type: "money" }, { key: "crescFaturamento", label: "Crescimento do faturamento", type: "percent" },
          { key: "conversao", label: "Pedidos por visita", type: "percent" },
        ],
        rows: series.map((r, i) => ({
          periodo: type === "mensal" ? ym(r.bucket) : r.bucket.slice(0, 4), visitas: r.sessions, visitantes: r.visitors, pedidos: r.orders,
          crescPedidos: grow(r.orders, series[i - 1]?.orders), potencial: r.potential, vendas: r.sales, faturamento: r.revenue,
          crescFaturamento: grow(r.revenue, series[i - 1]?.revenue), conversao: r.sessions ? r.orders / r.sessions : null,
        })),
      };
    }
  }
}

export function formatCell(v: unknown, t: ColType = "text"): string {
  if (v === null || v === undefined || v === "") return t === "text" || t === "date" ? "" : "—";
  if (t === "money") return (Number(v) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  if (t === "percent") return (Number(v) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
  if (t === "number") return Number(v).toLocaleString("pt-BR");
  if (t === "date" && v instanceof Date) return v.toLocaleString("pt-BR", { timeZone: TIMEZONE, dateStyle: "short", timeStyle: "short" });
  return String(v);
}
