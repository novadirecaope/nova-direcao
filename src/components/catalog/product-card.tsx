import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { ProductPlaceholder } from "./product-placeholder";
import { AddToCartButton } from "./add-to-cart-button";

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  code: string;
  priceCents: number | null;
  condition: string;
  isDemo: boolean;
  category: { name: string };
  brand?: { name: string } | null;
  images: { url: string; alt: string | null }[];
};

const conditionLabel: Record<string, string> = { NOVO: "Novo", REMANUFATURADO: "Remanufaturado", USADO: "Usado" };

export function ProductCard({ product, list }: { product: ProductCardData; list?: string }) {
  const image = product.images[0];
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:border-navy-200 hover:shadow-[var(--shadow-card-hover)]">
      <Link
        href={`/produtos/${product.slug}`}
        data-track="product_click"
        data-track-product={product.id}
        data-track-list={list}
        className="absolute inset-0 z-10"
        aria-label={`Ver ${product.name}`}
      />
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt ?? product.name}
            fill
            sizes="(min-width:1280px) 300px, (min-width:768px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <ProductPlaceholder />
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-navy-900 shadow-sm">{conditionLabel[product.condition] ?? product.condition}</span>
          {product.isDemo ? <span className="rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-amber-950">Exemplo</span> : null}
        </div>
        <span className="absolute right-3 top-3 grid size-9 translate-y-1 place-items-center rounded-full bg-navy-900 text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="size-4" />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-red-dark">{product.category.name}</p>
        <h3 className="mt-1.5 line-clamp-2 font-sans text-[15px] font-semibold leading-snug text-navy-900 sm:text-base">{product.name}</h3>
        <p className="mt-1 text-xs text-ink-soft">Cód. {product.code}{product.brand ? ` · ${product.brand.name}` : ""}</p>
        <div className="mt-auto flex flex-col gap-3 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <p className="font-display text-xl font-bold text-navy-900">{formatPrice(product.priceCents)}</p>
          <AddToCartButton
            size="sm"
            label="Adicionar"
            className="relative z-20"
            product={{
              productId: product.id,
              slug: product.slug,
              name: product.name,
              code: product.code,
              imageUrl: image?.url ?? null,
              unitPriceCents: product.priceCents,
            }}
          />
        </div>
      </div>
    </article>
  );
}
