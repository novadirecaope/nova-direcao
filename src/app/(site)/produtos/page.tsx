import type { Metadata } from "next";
import { searchCatalog, catalogFacets, type CatalogFilters } from "@/features/catalog/queries";
import { getSetting } from "@/features/content/settings";
import { CatalogView } from "@/components/catalog/catalog-view";
import { PageHero } from "@/components/site/page-hero";

export async function generateMetadata({ searchParams }: { searchParams: Promise<CatalogFilters> }): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.keys(sp).length > 0;
  return {
    title: sp.q ? `Busca: ${sp.q}` : "Catálogo de produtos",
    description: "Caixas de direção hidráulica, mecânica e elétrica, bombas, reservatórios, kits e óleos. Encontre por nome, código ou veículo.",
    alternates: { canonical: "/produtos" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<CatalogFilters> }) {
  const filters = await searchParams;
  const [result, facets, contact] = await Promise.all([searchCatalog(filters), catalogFacets(filters.montadora), getSetting("contact")]);
  return (
    <>
      <PageHero title="Catálogo de produtos" text="Encontre a peça certa por nome, código ou veículo e envie seu pedido pelo WhatsApp." crumbs={[{ label: "Produtos" }]} />
      <CatalogView result={result} facets={facets} filters={filters} basePath="/produtos" whatsapp={contact.whatsapp} />
    </>
  );
}
