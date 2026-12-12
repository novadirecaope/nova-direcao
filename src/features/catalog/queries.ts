import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

export const productCardSelect = {
  id: true,
  slug: true,
  name: true,
  code: true,
  priceCents: true,
  condition: true,
  isDemo: true,
  category: { select: { name: true } },
  brand: { select: { name: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
} satisfies Prisma.ProductSelect;

export type CatalogFilters = {
  q?: string;
  categoria?: string;
  marca?: string;
  montadora?: string;
  modelo?: string;
  ano?: string;
  ordem?: string;
  pagina?: string;
};

export const PAGE_SIZE = 24;

/**
 * Busca textual sem acento: cada palavra digitada precisa aparecer no nome, código,
 * marca, categoria ou aplicação (montadora/modelo/motor). Um ano (ex.: 2012) é
 * comparado com a faixa de anos das aplicações.
 */
async function searchIds(q: string | undefined, year: number | null): Promise<string[] | null> {
  const tokens = (q ?? "")
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/[%_\\]/g, ""))
    .filter((t) => t.length > 0)
    .slice(0, 8);
  const textTokens = tokens.filter((t) => !/^(19|20)\d{2}$/.test(t));
  const yearFromQ = tokens.find((t) => /^(19|20)\d{2}$/.test(t));
  const y = year ?? (yearFromQ ? Number(yearFromQ) : null);
  if (textTokens.length === 0 && y == null) return null;

  const conds = textTokens.map(
    (t) => Prisma.sql`unaccent(lower(h.hay)) LIKE unaccent(${"%" + t + "%"})`,
  );
  if (y != null) {
    conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "VehicleApplication" va WHERE va."productId" = h.id
      AND (va."yearFrom" IS NULL OR va."yearFrom" <= ${y}) AND (va."yearTo" IS NULL OR va."yearTo" >= ${y}))`);
  }

  const rows = await db.$queryRaw<{ id: string }[]>`
    WITH h AS (
      SELECT p.id,
        concat_ws(' ', p.name, p.code, c.name, b.name,
          string_agg(concat_ws(' ', v.make, v.model, v.engine), ' ')) AS hay
      FROM "Product" p
      JOIN "Category" c ON c.id = p."categoryId"
      LEFT JOIN "Brand" b ON b.id = p."brandId"
      LEFT JOIN "VehicleApplication" v ON v."productId" = p.id
      WHERE p.active = true
      GROUP BY p.id, c.name, b.name
    )
    SELECT h.id FROM h WHERE ${Prisma.join(conds, " AND ")}
  `;
  return rows.map((r) => r.id);
}

export async function searchCatalog(f: CatalogFilters) {
  const page = Math.max(1, Number(f.pagina) || 1);
  const year = f.ano && /^\d{4}$/.test(f.ano) ? Number(f.ano) : null;
  const ids = await searchIds(f.q, year);

  const where: Prisma.ProductWhereInput = {
    active: true,
    category: { active: true, ...(f.categoria ? { slug: f.categoria } : {}) },
    ...(f.marca ? { brand: { slug: f.marca } } : {}),
    ...(f.montadora || f.modelo
      ? {
          applications: {
            some: {
              ...(f.montadora ? { make: { equals: f.montadora, mode: "insensitive" } } : {}),
              ...(f.modelo ? { model: { equals: f.modelo, mode: "insensitive" } } : {}),
            },
          },
        }
      : {}),
    ...(ids ? { id: { in: ids } } : {}),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    f.ordem === "menor-preco"
      ? [{ priceCents: { sort: "asc", nulls: "last" } }]
      : f.ordem === "maior-preco"
        ? [{ priceCents: { sort: "desc", nulls: "last" } }]
        : f.ordem === "nome"
          ? [{ name: "asc" }]
          : [{ featured: "desc" }, { updatedAt: "desc" }];

  const [products, total] = await Promise.all([
    db.product.findMany({ where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: productCardSelect }),
    db.product.count({ where }),
  ]);
  return { products, total, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Opções dos filtros (somente o que existe em produtos ativos). */
export async function catalogFacets(make?: string) {
  const [categories, brands, makes, models] = await Promise.all([
    db.category.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true, _count: { select: { products: { where: { active: true } } } } },
    }),
    db.brand.findMany({
      where: { active: true, products: { some: { active: true } } },
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
    db.vehicleApplication.findMany({ where: { product: { active: true } }, distinct: ["make"], select: { make: true }, orderBy: { make: "asc" } }),
    make
      ? db.vehicleApplication.findMany({
          where: { product: { active: true }, make: { equals: make, mode: "insensitive" } },
          distinct: ["model"],
          select: { model: true },
          orderBy: { model: "asc" },
        })
      : Promise.resolve([] as { model: string }[]),
  ]);
  return { categories, brands, makes: makes.map((m) => m.make), models: models.map((m) => m.model) };
}
