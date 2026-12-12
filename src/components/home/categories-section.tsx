import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/components/site/section-heading";
import { Reveal } from "@/components/site/reveal";
import { categoryIcon } from "./category-icons";

type Cat = { id: string; name: string; slug: string; imageUrl: string | null; _count: { products: number } };

export function CategoriesSection({ categories }: { categories: Cat[] }) {
  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="container-site">
        <SectionHeading
          eyebrow="Categorias"
          title="Encontre a peça certa para cada sistema de direção"
          action={
            <Link href="/produtos" className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900 hover:text-brand-red-dark">
              Ver catálogo completo <ArrowRight className="size-4" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {categories.map((c, i) => {
            const Icon = categoryIcon(c.slug);
            return (
              <Reveal key={c.id} delay={i * 0.04}>
                <Link
                  href={`/categorias/${c.slug}`}
                  data-track="category_click"
                  data-track-category={c.id}
                  className="group relative flex h-full min-h-40 flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-navy-900 hover:shadow-[var(--shadow-card-hover)] sm:min-h-48 sm:p-6"
                >
                  {c.imageUrl ? (
                    <>
                      <Image src={c.imageUrl} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-900/40 to-transparent" />
                    </>
                  ) : null}
                  <span className={`relative grid size-11 place-items-center rounded-xl transition-colors duration-300 sm:size-12 ${c.imageUrl ? "bg-white/15 text-white backdrop-blur" : "bg-navy-50 text-navy-900 group-hover:bg-navy-900 group-hover:text-white"}`}>
                    <Icon className="size-5 sm:size-6" />
                  </span>
                  <div className="relative">
                    <h3 className={`font-sans text-sm font-semibold leading-snug sm:text-base ${c.imageUrl ? "text-white" : "text-navy-900"}`}>{c.name}</h3>
                    <p className={`mt-1 flex items-center gap-1 text-xs ${c.imageUrl ? "text-white/70" : "text-ink-soft"}`}>
                      {c._count.products} {c._count.products === 1 ? "produto" : "produtos"}
                      <ArrowRight className="size-3 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                    </p>
                  </div>
                  <span className="absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-brand-red transition-transform duration-300 group-hover:scale-x-100" />
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
