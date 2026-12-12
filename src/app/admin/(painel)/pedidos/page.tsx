import Link from "next/link";
import { Search } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { formatOrderNumber, formatPrice } from "@/lib/utils";
import { ORDER_STATUSES, STATUS_LABEL, STATUS_TONE, type OrderStatusKey } from "@/features/orders/status";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { Card, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { parseDayRange } from "@/lib/dates";

export const metadata = { title: "Pedidos" };
const PAGE_SIZE = 25;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; de?: string; ate?: string; produto?: string; pagina?: string }>;
}) {
  await requirePermission("orders.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const range = parseDayRange(sp.de, sp.ate);
  const status = ORDER_STATUSES.includes(sp.status as OrderStatusKey) ? (sp.status as OrderStatusKey) : undefined;

  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(range ? { createdAt: { gte: range.start, lt: range.end } } : {}),
    ...(sp.produto
      ? {
          items: {
            some: {
              OR: [
                { productName: { contains: sp.produto, mode: "insensitive" } },
                { productCode: { contains: sp.produto, mode: "insensitive" } },
              ],
            },
          },
        }
      : {}),
  };

  const [orders, total, sums] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { items: { select: { productName: true, quantity: true } } },
    }),
    db.order.count({ where }),
    db.order.aggregate({
      where: { ...where, status: status ?? { not: "CANCELADO" } },
      _sum: { estimatedTotalCents: true, confirmedSaleCents: true },
    }),
  ]);

  return (
    <>
      <PageHeader title="Pedidos" description="Pedidos enviados pelo site ao WhatsApp. Pedido não é venda: a venda só conta quando marcada como concluída com o valor real." />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Card className="p-4"><p className="text-xs text-ink-soft">Pedidos no filtro</p><p className="mt-1 font-display text-2xl font-bold text-navy-900">{total}</p></Card>
        <Card className="p-4"><p className="text-xs text-ink-soft">Valor potencial (sem cancelados)</p><p className="mt-1 font-display text-2xl font-bold text-navy-900">{formatPrice(sums._sum.estimatedTotalCents ?? 0)}</p></Card>
        <Card className="col-span-2 p-4 lg:col-span-1"><p className="text-xs text-ink-soft">Faturamento confirmado</p><p className="mt-1 font-display text-2xl font-bold text-cta">{formatPrice(sums._sum.confirmedSaleCents ?? 0)}</p></Card>
      </div>

      <form className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_200px_150px_150px_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <Input name="produto" defaultValue={sp.produto} placeholder="Produto ou código" className="pl-9" />
        </div>
        <Select name="status" defaultValue={status ?? ""}>
          <option value="">Todos os status</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </Select>
        <Input type="date" name="de" defaultValue={sp.de} aria-label="De" />
        <Input type="date" name="ate" defaultValue={sp.ate} aria-label="Até" />
        <Button type="submit" variant="secondary">Filtrar</Button>
      </form>

      {orders.length === 0 ? (
        <Card className="p-10 text-center text-sm text-ink-soft">Nenhum pedido encontrado.</Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[120px_150px_1fr_130px_190px] gap-4 border-b border-line bg-surface px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-soft md:grid">
            <span>Pedido</span><span>Data</span><span>Produtos</span><span className="text-right">Estimado</span><span>Status</span>
          </div>
          <ul className="divide-y divide-line">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/pedidos/${o.id}`} className="grid gap-1 px-4 py-3.5 transition hover:bg-surface md:grid-cols-[120px_150px_1fr_130px_190px] md:items-center md:gap-4">
                  <span className="font-display font-bold text-navy-900">{formatOrderNumber(o.number)}</span>
                  <span className="text-sm text-ink-soft">{o.createdAt.toLocaleString("pt-BR", { timeZone: "America/Recife", dateStyle: "short", timeStyle: "short" })}</span>
                  <span className="truncate text-sm">
                    {o.items.map((i) => `${i.quantity}× ${i.productName}`).join(", ")}
                    {o.customerName ? <span className="text-ink-soft"> · {o.customerName}</span> : null}
                  </span>
                  <span className="text-sm font-semibold md:text-right">{formatPrice(o.estimatedTotalCents)}</span>
                  <span><Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge></span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} basePath="/admin/pedidos" params={{ status, de: sp.de, ate: sp.ate, produto: sp.produto }} />
    </>
  );
}
