import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/catalog/product-form";

export const metadata = { title: "Novo produto" };

export default async function NewProductPage() {
  await requirePermission("catalog.manage");
  const [categories, brands] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <>
      <Link href="/admin/produtos" className="mb-3 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-navy-900"><ChevronLeft className="size-4" /> Produtos</Link>
      <PageHeader title="Novo produto" description="Depois de cadastrar, você poderá adicionar as fotos." />
      <ProductForm
        categories={categories}
        brands={brands}
        initial={{
          name: "", code: "", slug: "", categoryId: "", brandId: "", condition: "NOVO", warranty: "", price: "", priceOnRequest: false,
          shortDescription: "", description: "", active: true, featured: false, seoTitle: "", seoDescription: "", applications: [],
        }}
      />
    </>
  );
}
