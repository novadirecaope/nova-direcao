import Link from "next/link";
import { Suspense } from "react";
import { MessageCircle, SearchX } from "lucide-react";
import { ProductCard } from "./product-card";
import { CatalogFilters, CatalogSearchBar, SortSelect } from "./catalog-filters";
import { SearchTracker } from "./search-tracker";
import type { searchCatalog, catalogFacets, CatalogFilters as F } from "@/features/catalog/queries";
import { whatsappLink } from "@/lib/whatsapp";

type Result = Awaited<ReturnType<typeof searchCatalog>>;
type Facets = Awaited<ReturnType<typeof catalogFacets>>;

export function CatalogView({
  result,
  facets,
  filters,
  basePath,
  whatsapp,
  fixedCategory,
}: {
  result: Result;
  facets: Facets;
  filters: F;
  basePath: string;
  whatsapp: string;
  fixedCategory?: string;
}) {
  const { products, total, page, totalPages } = result;
  const askMsg = `Olá! Procurei no site da Nova Direção${filters.q ? ` por "${filters.q}"` : ""} e não encontrei. Vocês têm essa peça?`;

  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v && k !== "pagina") sp.set(k, v);
    if (p > 1) sp.set("pagina", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="container-site py-8 sm:py-10">
      <Suspense>
        <CatalogSearchBar initial={filters.q} />
      </Suspense>
      {filters.q ? <SearchTracker term={filters.q} results={total} /> : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[250px_1fr]">
        <Suspense>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <CatalogFilters facets={facets} fixedCategory={fixedCategory} />
          </div>
        </Suspense>

        <div className="min-w-0">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              <strong className="text-navy-900">{total}</strong> {total === 1 ? "produto encontrado" : "produtos encontrados"}
              {filters.q ? <> para “<strong className="text-navy-900">{filters.q}</strong>”</> : null}
            </p>
            <Suspense><SortSelect /></Suspense>
          </div>

          {products.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-navy-200 bg-white px-6 py-14 text-center">
              <SearchX className="mx-auto size-10 text-navy-300" />
              <h2 className="mt-4 text-2xl font-bold">Não encontrou a peça?</h2>
              <p className="mx-auto mt-2 max-w-md text-ink-soft">Nossa equipe pode localizar para você. Fale com um especialista e informe o veículo ou o código da peça.</p>
              <a
                href={whatsappLink(whatsapp, askMsg)}
                target="_blank"
                rel="noopener noreferrer"
                data-track="whatsapp_click"
                data-track-source="busca-sem-resultado"
                className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-cta px-6 font-semibold text-white hover:bg-cta-hover"
              >
                <MessageCircle className="size-5" /> Pergunte a um especialista
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
              {products.map((p) => <ProductCard key={p.id} product={p} list={fixedCategory ? `categoria-${fixedCategory}` : "catalogo"} />)}
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Paginação">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={pageHref(p)}
                  aria-current={p === page ? "page" : undefined}
                  className={`grid size-11 place-items-center rounded-xl text-sm font-semibold transition ${p === page ? "bg-navy-900 text-white" : "border border-line bg-white text-navy-900 hover:border-navy-900"}`}
                >
                  {p}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}
