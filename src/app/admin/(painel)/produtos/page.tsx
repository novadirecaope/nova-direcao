import Link from "next/link";
import Image from "next/image";
import { Plus, Search, ImageOff, Star } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { requirePermission, can } from "@/server/permissions";
import { db } from "@/server/db";
import { formatPrice } from "@/lib/utils";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { ButtonLink, Button } from "@/components/ui/button";
import { Card, Badge } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form";
import { ProductRowActions, DeleteDemoButton } from "./row-actions";

export const metadata = { title: "Produtos" };
const PAGE_SIZE = 20;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoria?: string; status?: string; pagina?: string }>;
}) {
  const user = await requirePermission("catalog.view");
  const canManage = can(user.role, "catalog.manage");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const q = sp.q?.trim();

  const where: Prisma.ProductWhereInput = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { code: { contains: q, mode: "insensitive" } },
            { applications: { some: { model: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
    ...(sp.categoria ? { categoryId: sp.categoria } : {}),
    ...(sp.status === "ativos" ? { active: true } : {}),
    ...(sp.status === "inativos" ? { active: false } : {}),
    ...(sp.status === "destaque" ? { featured: true } : {}),
    ...(sp.status === "exemplo" ? { isDemo: true } : {}),
    ...(sp.status === "sem-imagem" ? { images: { none: {} } } : {}),
  };

  const [products, total, categories, demoCount] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { category: { select: { name: true } }, brand: { select: { name: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
    }),
    db.product.count({ where }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.product.count({ where: { isDemo: true } }),
  ]);

  return (
    <>
      <PageHeader
        title="Produtos"
        description={`${total} produto(s) encontrado(s)`}
        actions={canManage ? <ButtonLink href="/admin/produtos/novo"><Plus className="size-4" /> Novo produto</ButtonLink> : null}
      />

      {canManage && demoCount > 0 ? (
        <Card className="mb-5 flex flex-col gap-3 border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-900">
            Há <strong>{demoCount} produto(s) de exemplo</strong> no catálogo. Eles aparecem no site com o selo “Exemplo” e devem ser excluídos antes da publicação.
          </p>
          <DeleteDemoButton count={demoCount} />
        </Card>
      ) : null}

      <form className="mb-5 grid gap-2 sm:grid-cols-[1fr_200px_180px_auto]" role="search">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <Input name="q" defaultValue={q} placeholder="Nome, código ou modelo do veículo" className="pl-9" />
        </div>
        <Select name="categoria" defaultValue={sp.categoria ?? ""}>
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select name="status" defaultValue={sp.status ?? ""}>
          <option value="">Todos</option>
          <option value="ativos">Ativos</option>
          <option value="inativos">Inativos</option>
          <option value="destaque">Destaques da Home</option>
          <option value="sem-imagem">Sem imagem</option>
          <option value="exemplo">Exemplos</option>
        </Select>
        <Button type="submit" variant="secondary">Filtrar</Button>
      </form>

      {products.length === 0 ? (
        <Card className="p-10 text-center text-sm text-ink-soft">Nenhum produto encontrado com esses filtros.</Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line">
            {products.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <Link href={`/admin/produtos/${p.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface">
                    {p.images[0] ? (
                      <Image src={p.images[0].url} alt="" fill sizes="64px" className="object-cover" />
                    ) : (
                      <ImageOff className="size-5 text-ink-soft/50" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy-900">{p.name}</p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      Cód. {p.code} · {p.category.name}{p.brand ? ` · ${p.brand.name}` : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {p.active ? <Badge tone="green">Ativo</Badge> : <Badge tone="gray">Inativo</Badge>}
                      {p.featured ? <Badge tone="blue"><Star className="size-3" /> Destaque</Badge> : null}
                      {p.isDemo ? <Badge tone="amber">Exemplo</Badge> : null}
                    </div>
                  </div>
                </Link>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <p className="font-display text-lg font-bold text-navy-900">{formatPrice(p.priceCents)}</p>
                  {canManage ? <ProductRowActions id={p.id} active={p.active} featured={p.featured} /> : null}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} basePath="/admin/produtos" params={{ q, categoria: sp.categoria, status: sp.status }} />
    </>
  );
}
