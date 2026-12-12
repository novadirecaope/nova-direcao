import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { searchCatalog, catalogFacets, type CatalogFilters } from "@/features/catalog/queries";
import { getSetting } from "@/features/content/settings";
import { CatalogView } from "@/components/catalog/catalog-view";
import { PageHero } from "@/components/site/page-hero";
import { CategoryViewTracker } from "@/components/catalog/view-trackers";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<CatalogFilters> };

async function getCategory(slug: string) {
  return db.category.findFirst({ where: { slug, active: true } });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cat = await getCategory((await params).slug);
  if (!cat) return {};
  return {
    title: cat.name,
    description: cat.description ?? `${cat.name} com garantia e atendimento especializado da Nova Direção. Atendemos todo o Brasil.`,
    alternates: { canonical: `/categorias/${cat.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const cat = await getCategory(slug);
  if (!cat) notFound();
  const filters = { ...(await searchParams), categoria: slug };
  const [result, facets, contact] = await Promise.all([searchCatalog(filters), catalogFacets(filters.montadora), getSetting("contact")]);
  return (
    <>
      <PageHero title={cat.name} text={cat.description ?? undefined} crumbs={[{ href: "/produtos", label: "Produtos" }, { label: cat.name }]} />
      <CategoryViewTracker categoryId={cat.id} />
      <CatalogView result={result} facets={facets} filters={filters} basePath={`/categorias/${slug}`} whatsapp={contact.whatsapp} fixedCategory={slug} />
    </>
  );
}
