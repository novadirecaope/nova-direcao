import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { getSetting } from "@/features/content/settings";
import type { Granularity } from "./periods";

type Win = { start: Date; end: Date };

/** Indicadores principais de um intervalo. Todos vêm de eventos e pedidos reais. */
export async function kpis({ start, end }: Win) {
  const { abandonmentHours } = await getSetting("analytics");
  const abandonCutoff = new Date(Date.now() - abandonmentHours * 3600_000);
  const range = { gte: start, lt: end };

  const [sessions, uniqueRows, eventCounts, cartsCreated, cartsAbandoned, abandonedValue, ordersAgg, salesAgg, ordersCanceled, trackedOrders] = await Promise.all([
    db.visitSession.count({ where: { startedAt: range } }),
    db.$queryRaw<{ n: bigint }[]>`SELECT COUNT(DISTINCT "visitorId") AS n FROM "VisitSession" WHERE "startedAt" >= ${start} AND "startedAt" < ${end}`,
    db.event.groupBy({ by: ["type"], where: { createdAt: range }, _count: { _all: true } }),
    db.cart.count({ where: { createdAt: range } }),
    db.cart.count({ where: { createdAt: range, status: { not: "CONVERTIDO" }, items: { some: {} }, lastActivityAt: { lt: abandonCutoff } } }),
    db.cart.aggregate({ where: { createdAt: range, status: { not: "CONVERTIDO" }, items: { some: {} }, lastActivityAt: { lt: abandonCutoff } }, _sum: { totalCents: true } }),
    db.order.aggregate({ where: { createdAt: range, status: { not: "CANCELADO" } }, _count: { _all: true }, _sum: { estimatedTotalCents: true } }),
    db.order.aggregate({ where: { saleConfirmedAt: range, status: "VENDA_CONCLUIDA" }, _count: { _all: true }, _sum: { confirmedSaleCents: true } }),
    db.order.count({ where: { createdAt: range, status: "CANCELADO" } }),
    db.order.count({ where: { createdAt: range, sessionId: { not: null } } }),
  ]);

  const ev = Object.fromEntries(eventCounts.map((e) => [e.type, e._count._all])) as Record<string, number>;
  const orders = ordersAgg._count._all;
  const potential = ordersAgg._sum.estimatedTotalCents ?? 0;
  return {
    sessions,
    uniqueVisitors: Number(uniqueRows[0]?.n ?? 0),
    pageViews: ev.page_view ?? 0,
    productViews: ev.product_view ?? 0,
    productClicks: ev.product_click ?? 0,
    searches: ev.search ?? 0,
    whatsappClicks: ev.whatsapp_click ?? 0,
    addToCart: ev.add_to_cart ?? 0,
    checkoutStarts: ev.checkout_start ?? 0,
    cartsCreated,
    cartsAbandoned,
    abandonedValue: abandonedValue._sum.totalCents ?? 0,
    abandonmentRate: cartsCreated ? cartsAbandoned / cartsCreated : 0,
    orders,
    ordersCanceled,
    potential,
    avgTicket: orders ? Math.round(potential / orders) : 0,
    // Conversão = pedidos de visitas rastreadas ÷ visitas rastreadas (mesma base)
    conversion: sessions ? trackedOrders / sessions : 0,
    sales: salesAgg._count._all,
    revenue: salesAgg._sum.confirmedSaleCents ?? 0,
  };
}
export type Kpis = Awaited<ReturnType<typeof kpis>>;

const TRUNC: Record<Granularity, Prisma.Sql> = {
  day: Prisma.sql`'day'`,
  week: Prisma.sql`'week'`,
  month: Prisma.sql`'month'`,
  year: Prisma.sql`'year'`,
};

/** Série temporal (visitas, visitantes, pedidos, cliques no WhatsApp, vendas) no fuso local. */
export async function timeSeries({ start, end }: Win, g: Granularity) {
  const t = TRUNC[g];
  const rows = await db.$queryRaw<{ bucket: Date; sessions: bigint; visitors: bigint; orders: bigint; potential: bigint | null; whatsapp: bigint; sales: bigint; revenue: bigint | null }[]>`
    WITH buckets AS (
      SELECT generate_series(
        date_trunc(${t}, ${start}::timestamptz AT TIME ZONE 'America/Recife'),
        date_trunc(${t}, (${end}::timestamptz - interval '1 second') AT TIME ZONE 'America/Recife'),
        ('1 ' || ${t})::interval
      ) AS bucket
    ),
    s AS (
      SELECT date_trunc(${t}, "startedAt" AT TIME ZONE 'America/Recife') AS bucket, COUNT(*) AS sessions, COUNT(DISTINCT "visitorId") AS visitors
      FROM "VisitSession" WHERE "startedAt" >= ${start} AND "startedAt" < ${end} GROUP BY 1
    ),
    o AS (
      SELECT date_trunc(${t}, "createdAt" AT TIME ZONE 'America/Recife') AS bucket, COUNT(*) AS orders, SUM("estimatedTotalCents") AS potential
      FROM "Order" WHERE "createdAt" >= ${start} AND "createdAt" < ${end} AND status <> 'CANCELADO' GROUP BY 1
    ),
    w AS (
      SELECT date_trunc(${t}, "createdAt" AT TIME ZONE 'America/Recife') AS bucket, COUNT(*) AS whatsapp
      FROM "Event" WHERE type = 'whatsapp_click' AND "createdAt" >= ${start} AND "createdAt" < ${end} GROUP BY 1
    ),
    v AS (
      SELECT date_trunc(${t}, "saleConfirmedAt" AT TIME ZONE 'America/Recife') AS bucket, COUNT(*) AS sales, SUM("confirmedSaleCents") AS revenue
      FROM "Order" WHERE status = 'VENDA_CONCLUIDA' AND "saleConfirmedAt" >= ${start} AND "saleConfirmedAt" < ${end} GROUP BY 1
    )
    SELECT b.bucket, COALESCE(s.sessions,0) AS sessions, COALESCE(s.visitors,0) AS visitors, COALESCE(o.orders,0) AS orders,
           o.potential, COALESCE(w.whatsapp,0) AS whatsapp, COALESCE(v.sales,0) AS sales, v.revenue
    FROM buckets b
    LEFT JOIN s USING (bucket) LEFT JOIN o USING (bucket) LEFT JOIN w USING (bucket) LEFT JOIN v USING (bucket)
    ORDER BY b.bucket
  `;
  return rows.map((r) => ({
    bucket: r.bucket.toISOString().slice(0, 10),
    sessions: Number(r.sessions),
    visitors: Number(r.visitors),
    orders: Number(r.orders),
    potential: Number(r.potential ?? 0),
    whatsapp: Number(r.whatsapp),
    sales: Number(r.sales),
    revenue: Number(r.revenue ?? 0),
  }));
}

/** Produtos por tipo de evento (mais vistos, mais adicionados...). */
export async function topProducts({ start, end }: Win, type: string, take = 8) {
  const rows = await db.event.groupBy({
    by: ["productId"],
    where: { type, createdAt: { gte: start, lt: end }, productId: { not: null } },
    _count: { _all: true },
    orderBy: { _count: { productId: "desc" } },
    take,
  });
  const products = await db.product.findMany({ where: { id: { in: rows.map((r) => r.productId!) } }, select: { id: true, name: true, code: true } });
  const byId = new Map(products.map((p) => [p.id, p]));
  return rows.map((r) => ({ id: r.productId!, name: byId.get(r.productId!)?.name ?? "Produto excluído", code: byId.get(r.productId!)?.code ?? "", count: r._count._all }));
}

/** Produtos mais solicitados em pedidos (quantidade). */
export async function topOrderedProducts({ start, end }: Win, take = 8) {
  const rows = await db.orderItem.groupBy({
    by: ["productCode", "productName"],
    where: { order: { createdAt: { gte: start, lt: end }, status: { not: "CANCELADO" } } },
    _sum: { quantity: true, subtotalCents: true },
    _count: { _all: true },
    orderBy: { _sum: { quantity: "desc" } },
    take,
  });
  return rows.map((r) => ({ code: r.productCode, name: r.productName, quantity: r._sum.quantity ?? 0, value: r._sum.subtotalCents ?? 0, orders: r._count._all }));
}

export async function topCategories({ start, end }: Win, take = 8) {
  const rows = await db.$queryRaw<{ categoryId: string; n: bigint }[]>`
    SELECT COALESCE(e."categoryId", p."categoryId") AS "categoryId", COUNT(*) AS n
    FROM "Event" e LEFT JOIN "Product" p ON p.id = e."productId"
    WHERE e."createdAt" >= ${start} AND e."createdAt" < ${end}
      AND e.type IN ('category_view','category_click','product_view')
      AND COALESCE(e."categoryId", p."categoryId") IS NOT NULL
    GROUP BY 1 ORDER BY n DESC LIMIT ${take}
  `;
  const cats = await db.category.findMany({ where: { id: { in: rows.map((r) => r.categoryId) } }, select: { id: true, name: true } });
  const byId = new Map(cats.map((c) => [c.id, c.name]));
  return rows.map((r) => ({ name: byId.get(r.categoryId) ?? "Categoria excluída", count: Number(r.n) }));
}

export async function topSearches({ start, end }: Win, take = 10) {
  const rows = await db.$queryRaw<{ term: string; n: bigint; zero: bigint }[]>`
    SELECT "searchTerm" AS term, COUNT(*) AS n,
           SUM(CASE WHEN (metadata->>'results')::int = 0 THEN 1 ELSE 0 END) AS zero
    FROM "Event" WHERE type = 'search' AND "searchTerm" IS NOT NULL AND "createdAt" >= ${start} AND "createdAt" < ${end}
    GROUP BY 1 ORDER BY n DESC LIMIT ${take}
  `;
  return rows.map((r) => ({ term: r.term, count: Number(r.n), noResults: Number(r.zero) }));
}

export async function channels({ start, end }: Win) {
  const [sessions, orders, tracked] = await Promise.all([
    db.visitSession.groupBy({ by: ["channel"], where: { startedAt: { gte: start, lt: end } }, _count: { _all: true } }),
    db.order.groupBy({ by: ["channel"], where: { createdAt: { gte: start, lt: end }, status: { not: "CANCELADO" } }, _count: { _all: true }, _sum: { estimatedTotalCents: true } }),
    db.order.groupBy({ by: ["channel"], where: { createdAt: { gte: start, lt: end }, status: { not: "CANCELADO" }, sessionId: { not: null } }, _count: { _all: true } }),
  ]);
  type Row = { channel: string; sessions: number; orders: number; trackedOrders: number; potential: number };
  const map = new Map<string, Row>();
  for (const s of sessions) map.set(s.channel, { channel: s.channel, sessions: s._count._all, orders: 0, trackedOrders: 0, potential: 0 });
  for (const o of orders) {
    const k = o.channel ?? "direto";
    const cur = map.get(k) ?? { channel: k, sessions: 0, orders: 0, trackedOrders: 0, potential: 0 };
    cur.orders += o._count._all;
    cur.potential += o._sum.estimatedTotalCents ?? 0;
    map.set(k, cur);
  }
  for (const t of tracked) {
    const cur = map.get(t.channel ?? "direto");
    if (cur) cur.trackedOrders += t._count._all;
  }
  return [...map.values()].sort((a, b) => b.sessions - a.sessions || b.orders - a.orders);
}

/** Funil por visitas distintas que chegaram a cada etapa. */
export async function funnel({ start, end }: Win) {
  const [row] = await db.$queryRaw<{ visits: bigint; viewed: bigint; added: bigint; checkout: bigint }[]>`
    SELECT
      (SELECT COUNT(*) FROM "VisitSession" WHERE "startedAt" >= ${start} AND "startedAt" < ${end}) AS visits,
      (SELECT COUNT(DISTINCT "sessionId") FROM "Event" WHERE type = 'product_view' AND "createdAt" >= ${start} AND "createdAt" < ${end}) AS viewed,
      (SELECT COUNT(DISTINCT "sessionId") FROM "Event" WHERE type = 'add_to_cart' AND "createdAt" >= ${start} AND "createdAt" < ${end}) AS added,
      (SELECT COUNT(DISTINCT "sessionId") FROM "Event" WHERE type = 'checkout_start' AND "createdAt" >= ${start} AND "createdAt" < ${end}) AS checkout
  `;
  const [orders, sales] = await Promise.all([
    // Só pedidos de visitas rastreadas (com consentimento), para o funil ser comparável
    db.order.count({ where: { createdAt: { gte: start, lt: end }, sessionId: { not: null } } }),
    db.order.count({ where: { createdAt: { gte: start, lt: end }, sessionId: { not: null }, status: "VENDA_CONCLUIDA" } }),
  ]);
  return [
    { label: "Visitantes", value: Number(row.visits) },
    { label: "Visualizações de produtos", value: Number(row.viewed) },
    { label: "Adições ao carrinho", value: Number(row.added) },
    { label: "Início da finalização", value: Number(row.checkout) },
    { label: "Pedidos enviados ao WhatsApp", value: orders },
    { label: "Vendas confirmadas", value: sales },
  ];
}

export { growth } from "./metrics-shared";

/** Contagem de eventos por tipo no período. */
export async function eventCounts({ start, end }: Win) {
  const rows = await db.event.groupBy({ by: ["type"], where: { createdAt: { gte: start, lt: end } }, _count: { _all: true } });
  return rows.map((r) => ({ type: r.type, count: r._count._all })).sort((a, b) => b.count - a.count);
}

/** Pesquisas sem resultado (termos que o catálogo ainda não atende). */
export async function zeroResultSearches({ start, end }: Win, take = 10) {
  const rows = await db.$queryRaw<{ term: string; n: bigint }[]>`
    SELECT "searchTerm" AS term, COUNT(*) AS n FROM "Event"
    WHERE type = 'search' AND "searchTerm" IS NOT NULL AND (metadata->>'results')::int = 0
      AND "createdAt" >= ${start} AND "createdAt" < ${end}
    GROUP BY 1 ORDER BY n DESC LIMIT ${take}
  `;
  return rows.map((r) => ({ term: r.term, count: Number(r.n) }));
}

/**
 * Carrinhos abandonados: têm itens, não viraram pedido e estão sem atividade há mais
 * que o prazo configurado. Visitantes continuam anônimos (sem dados pessoais).
 */
export async function abandonedCarts({ start, end }: Win, page = 1, pageSize = 20) {
  const { abandonmentHours } = await getSetting("analytics");
  const cutoff = new Date(Date.now() - abandonmentHours * 3600_000);
  const where = { createdAt: { gte: start, lt: end }, status: { not: "CONVERTIDO" as const }, items: { some: {} }, lastActivityAt: { lt: cutoff } };
  const [total, value, carts, created, converted, topRows] = await Promise.all([
    db.cart.count({ where }),
    db.cart.aggregate({ where, _sum: { totalCents: true } }),
    db.cart.findMany({
      where,
      orderBy: { lastActivityAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { items: { include: { product: { select: { name: true, code: true } } } } },
    }),
    db.cart.count({ where: { createdAt: { gte: start, lt: end }, items: { some: {} } } }),
    db.cart.count({ where: { createdAt: { gte: start, lt: end }, status: "CONVERTIDO" } }),
    db.cartItem.groupBy({ by: ["productId"], where: { cart: where }, _count: { _all: true }, _sum: { quantity: true }, orderBy: { _count: { productId: "desc" } }, take: 8 }),
  ]);
  const prods = await db.product.findMany({ where: { id: { in: topRows.map((r) => r.productId) } }, select: { id: true, name: true, code: true } });
  const byId = new Map(prods.map((p) => [p.id, p]));
  return {
    abandonmentHours,
    total,
    value: value._sum.totalCents ?? 0,
    created,
    converted,
    rate: created ? total / created : 0,
    topProducts: topRows.map((r) => ({ name: byId.get(r.productId)?.name ?? "Produto excluído", code: byId.get(r.productId)?.code ?? "", carts: r._count._all, quantity: r._sum.quantity ?? 0 })),
    carts: carts.map((c) => ({
      id: c.id,
      sessionId: c.sessionId,
      visitorId: c.visitorId,
      channel: c.channel,
      createdAt: c.createdAt,
      lastActivityAt: c.lastActivityAt,
      totalCents: c.totalCents,
      quantity: c.items.reduce((s, i) => s + i.quantity, 0),
      items: c.items.map((i) => ({ name: i.product.name, code: i.product.code, quantity: i.quantity, unitPriceCents: i.unitPriceCents })),
    })),
  };
}
