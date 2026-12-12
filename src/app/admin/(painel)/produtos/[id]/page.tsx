import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { requirePermission } from "@/server/permissions";
import { db } from "@/server/db";
import { PageHeader } from "@/components/admin/page-header";
import { ProductForm } from "@/components/admin/catalog/product-form";
import { ImageManager } from "@/components/admin/catalog/image-manager";
import { Badge } from "@/components/ui/card";

export const metadata = { title: "Editar produto" };

function centsToInput(c: number | null) {
  return c == null ? "" : (c / 100).toFixed(2).replace(".", ",");
}

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ criado?: string }> }) {
  await requirePermission("catalog.manage");
  const { id } = await params;
  const { criado } = await searchParams;
  const [product, categories, brands] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, applications: true } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();

  return (
    <>
      <Link href="/admin/produtos" className="mb-3 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-navy-900"><ChevronLeft className="size-4" /> Produtos</Link>
      <PageHeader
        title={product.name}
        description={`Código ${product.code}`}
        actions={
          <>
            {product.isDemo ? <Badge tone="amber">Produto de exemplo</Badge> : null}
            {product.active ? (
              <Link href={`/produtos/${product.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-900 hover:text-brand-red-dark">Ver no site <ExternalLink className="size-3.5" /></Link>
            ) : null}
          </>
        }
      />
      {criado ? <p className="mb-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Produto cadastrado. Agora adicione as fotos.</p> : null}
      <div className="space-y-5">
        <ImageManager productId={product.id} images={product.images.map((i) => ({ id: i.id, url: i.url, alt: i.alt }))} />
        <ProductForm
          categories={categories}
          brands={brands}
          initial={{
            id: product.id,
            name: product.name,
            code: product.code,
            slug: product.slug,
            categoryId: product.categoryId,
            brandId: product.brandId ?? "",
            condition: product.condition,
            warranty: product.warranty ?? "",
            price: centsToInput(product.priceCents),
            priceOnRequest: product.priceCents == null,
            shortDescription: product.shortDescription ?? "",
            description: product.description ?? "",
            active: product.active,
            featured: product.featured,
            seoTitle: product.seoTitle ?? "",
            seoDescription: product.seoDescription ?? "",
            applications: product.applications.map((a) => ({
              make: a.make, model: a.model, yearFrom: a.yearFrom?.toString() ?? "", yearTo: a.yearTo?.toString() ?? "", engine: a.engine ?? "", notes: a.notes ?? "",
            })),
          }}
        />
      </div>
    </>
  );
}
