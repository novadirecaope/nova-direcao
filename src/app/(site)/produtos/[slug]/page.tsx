import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck, Tag, Wrench, Truck } from "lucide-react";
import { db } from "@/server/db";
import { getSetting } from "@/features/content/settings";
import { productCardSelect } from "@/features/catalog/queries";
import { formatPrice } from "@/lib/utils";
import { PageHero } from "@/components/site/page-hero";
import { ProductGallery } from "@/components/catalog/product-gallery";
import { ProductPurchase } from "@/components/catalog/product-purchase";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductViewTracker } from "@/components/catalog/view-trackers";
import { Reveal } from "@/components/site/reveal";

export const revalidate = 300;

const conditionLabel: Record<string, string> = { NOVO: "Novo", REMANUFATURADO: "Remanufaturado", USADO: "Usado" };

type Props = { params: Promise<{ slug: string }> };

async function getProduct(slug: string) {
  return db.product.findFirst({
    where: { slug, active: true, category: { active: true } },
    include: {
      category: true,
      brand: true,
      images: { orderBy: { sortOrder: "asc" } },
      applications: { orderBy: [{ make: "asc" }, { model: "asc" }, { yearFrom: "asc" }] },
    },
  });
}

export async function generateStaticParams() {
  const products = await db.product.findMany({ where: { active: true }, select: { slug: true }, take: 200 });
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  const description = p.seoDescription ?? p.shortDescription ?? `${p.name} — código ${p.code}. ${p.category.name} com garantia Nova Direção.`;
  return {
    title: p.seoTitle ?? `${p.name} (${p.code})`,
    description,
    alternates: { canonical: `/produtos/${p.slug}` },
    openGraph: { title: p.name, description, images: p.images[0] ? [{ url: p.images[0].url }] : undefined, type: "website" },
    robots: p.isDemo ? { index: false, follow: false } : undefined,
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [contact, related] = await Promise.all([
    getSetting("contact"),
    db.product.findMany({
      where: { active: true, categoryId: product.categoryId, id: { not: product.id } },
      orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
      take: 4,
      select: productCardSelect,
    }),
  ]);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.code,
    mpn: product.code,
    category: product.category.name,
    description: product.shortDescription ?? product.description ?? undefined,
    image: product.images.map((i) => (i.url.startsWith("http") ? i.url : `${siteUrl}${i.url}`)),
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    itemCondition: `https://schema.org/${product.condition === "NOVO" ? "NewCondition" : product.condition === "USADO" ? "UsedCondition" : "RefurbishedCondition"}`,
    offers:
      product.priceCents != null
        ? { "@type": "Offer", priceCurrency: "BRL", price: (product.priceCents / 100).toFixed(2), availability: "https://schema.org/InStock", url: `${siteUrl}/produtos/${product.slug}` }
        : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductViewTracker productId={product.id} valueCents={product.priceCents} />
      <PageHero
        title={product.name}
        crumbs={[{ href: "/produtos", label: "Produtos" }, { href: `/categorias/${product.category.slug}`, label: product.category.name }, { label: product.code }]}
      />

      <div className="container-site grid gap-10 py-10 pb-28 sm:pb-14 lg:grid-cols-2 lg:gap-14">
        <Reveal><ProductGallery images={product.images.map((i) => ({ url: i.url, alt: i.alt }))} name={product.name} isDemo={product.isDemo} /></Reveal>

        <Reveal delay={0.08}>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-navy-900 px-3 py-1 font-semibold text-white">{conditionLabel[product.condition]}</span>
            <span className="rounded-full bg-surface px-3 py-1 font-medium text-ink-soft">Cód. {product.code}</span>
            {product.brand ? <span className="rounded-full bg-surface px-3 py-1 font-medium text-ink-soft">{product.brand.name}</span> : null}
          </div>
          {product.shortDescription ? <p className="mt-5 text-lg leading-relaxed text-ink-soft">{product.shortDescription}</p> : null}

          <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">Preço</p>
            <p className="mt-1 font-display text-4xl font-bold text-navy-900">{formatPrice(product.priceCents)}</p>
            <p className="mt-1 text-xs text-ink-soft">Valor de referência. Disponibilidade, frete e pagamento são confirmados no atendimento pelo WhatsApp.</p>
          </div>

          <div className="mt-6">
            <ProductPurchase
              whatsapp={contact.whatsapp}
              product={{ productId: product.id, slug: product.slug, name: product.name, code: product.code, imageUrl: product.images[0]?.url ?? null, unitPriceCents: product.priceCents }}
            />
          </div>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            <li className="flex gap-3 rounded-xl border border-line p-4">
              <ShieldCheck className="size-5 shrink-0 text-cta" />
              <span className="text-sm"><strong className="block text-navy-900">Garantia</strong><span className="text-ink-soft">{product.warranty ?? "Consulte as condições no atendimento."}</span></span>
            </li>
            <li className="flex gap-3 rounded-xl border border-line p-4">
              <Truck className="size-5 shrink-0 text-cta" />
              <span className="text-sm"><strong className="block text-navy-900">Envio para todo o Brasil</strong><span className="text-ink-soft">Frete combinado no atendimento.</span></span>
            </li>
          </ul>
        </Reveal>
      </div>

      <div className="container-site grid gap-6 pb-16 lg:grid-cols-[1fr_1fr]">
        {product.description ? (
          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <h2 className="flex items-center gap-2 text-xl font-bold"><Tag className="size-5 text-navy-400" /> Descrição</h2>
            <div className="mt-4 whitespace-pre-line leading-relaxed text-ink-soft">{product.description}</div>
          </section>
        ) : null}
        <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Wrench className="size-5 text-navy-400" /> Aplicação e compatibilidade</h2>
          {product.applications.length === 0 ? (
            <p className="mt-4 text-ink-soft">Consulte a compatibilidade com um especialista pelo WhatsApp.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-ink-soft">
                  <tr><th className="py-2 pr-4 font-semibold">Montadora</th><th className="py-2 pr-4 font-semibold">Modelo</th><th className="py-2 pr-4 font-semibold">Anos</th><th className="py-2 font-semibold">Motor</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {product.applications.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-4 font-medium text-navy-900">{a.make}</td>
                      <td className="py-2.5 pr-4">{a.model}</td>
                      <td className="py-2.5 pr-4 whitespace-nowrap">{a.yearFrom ?? "—"}{a.yearTo && a.yearTo !== a.yearFrom ? ` a ${a.yearTo}` : ""}</td>
                      <td className="py-2.5">{a.engine ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {related.length > 0 ? (
        <section className="bg-surface py-16">
          <div className="container-site">
            <h2 className="mb-8 text-2xl font-bold sm:text-3xl">Produtos relacionados</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {related.map((p) => <ProductCard key={p.id} product={p} list="relacionados" />)}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
