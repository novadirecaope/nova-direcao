import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { PageHeader } from "@/components/admin/page-header";
import { TaxonomyEditor } from "@/components/admin/catalog/taxonomy-editor";

export const metadata = { title: "Categorias" };

export default async function CategoriesPage() {
  await requirePermission("catalog.manage");
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <>
      <PageHeader title="Categorias" description="Organize o catálogo. A imagem aparece na Home e na página da categoria." />
      <TaxonomyEditor
        kind="category"
        items={cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug, active: c.active, description: c.description, sortOrder: c.sortOrder, imageUrl: c.imageUrl, count: c._count.products }))}
      />
    </>
  );
}
