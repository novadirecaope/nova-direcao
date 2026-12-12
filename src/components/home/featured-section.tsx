import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/components/site/section-heading";
import { Reveal } from "@/components/site/reveal";
import { ProductCard, type ProductCardData } from "@/components/catalog/product-card";
import { ButtonLink } from "@/components/ui/button";

export function FeaturedSection({ products }: { products: ProductCardData[] }) {
  if (products.length === 0) return null;
  return (
    <section className="bg-surface py-20 sm:py-24">
      <div className="container-site">
        <SectionHeading
          eyebrow="Destaques"
          title="Produtos em destaque"
          text="Seleção de peças com alta procura. Adicione ao carrinho e envie seu pedido pelo WhatsApp."
          action={<ButtonLink href="/produtos" variant="outline">Ver todos <ArrowRight className="size-4" /></ButtonLink>}
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.05} className="h-full [&>article]:h-full">
              <ProductCard product={p} list="home-destaques" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
