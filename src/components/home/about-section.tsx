import Image from "next/image";
import { ArrowRight, Factory, Store } from "lucide-react";
import { Reveal } from "@/components/site/reveal";
import { ButtonLink } from "@/components/ui/button";

export function AboutSection({ title, text }: { title: string; text: string }) {
  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-28">
      <div className="bg-blueprint-light pointer-events-none absolute inset-y-0 right-0 w-1/2 [mask-image:linear-gradient(to_left,black,transparent)]" aria-hidden />
      <div className="container-site relative grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <p className="eyebrow">Sobre a Nova Direção</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">{title}</h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-soft">{text}</p>
          <ButtonLink href="/sobre" variant="secondary" className="mt-8">
            Conheça nossa história <ArrowRight className="size-4" />
          </ButtonLink>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2">
          <Reveal delay={0.1} className="group rounded-2xl border border-line bg-surface p-6 transition hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]">
            <Factory className="size-7 text-brand-red" />
            <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-ink-soft">Fábrica</p>
            <p className="mt-1 font-display text-2xl font-bold italic text-navy-900">Itapevi / SP</p>
            <p className="mt-2 text-sm text-ink-soft">Estrutura própria de fabricação.</p>
          </Reveal>
          <Reveal delay={0.18} className="group rounded-2xl border border-line bg-surface p-6 transition hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)] sm:translate-y-10">
            <Store className="size-7 text-brand-red" />
            <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-ink-soft">Loja física</p>
            <p className="mt-1 font-display text-2xl font-bold italic text-navy-900">Jaboatão / PE</p>
            <p className="mt-2 text-sm text-ink-soft">Candeias, região metropolitana do Recife.</p>
          </Reveal>
          <Reveal delay={0.26} className="relative overflow-hidden rounded-2xl bg-navy-900 p-6 text-white sm:col-span-2 sm:mt-10">
            <Image src="/brand/icon-512.png" alt="" width={200} height={200} className="pointer-events-none absolute -right-8 -top-8 size-44 opacity-20" aria-hidden />
            <p className="font-display text-5xl font-extrabold italic text-brand-red">+20</p>
            <p className="mt-1 text-sm font-medium text-white/90">anos de experiência em direção automotiva, atendendo todo o Brasil.</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
