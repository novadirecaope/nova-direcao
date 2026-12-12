import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { PageHeader } from "@/components/admin/page-header";
import { TaxonomyEditor } from "@/components/admin/catalog/taxonomy-editor";

export const metadata = { title: "Marcas" };

export default async function BrandsPage() {
  await requirePermission("catalog.manage");
  const brands = await db.brand.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <>
      <PageHeader title="Marcas" description="Marcas usadas no filtro do catálogo. Excluir uma marca deixa os produtos sem marca." />
      <TaxonomyEditor kind="brand" items={brands.map((b) => ({ id: b.id, name: b.name, slug: b.slug, active: b.active, count: b._count.products }))} />
    </>
  );
}
