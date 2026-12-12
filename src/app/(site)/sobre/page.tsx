import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Factory, Store, Target, ShieldCheck, Handshake, Award, MessageCircle } from "lucide-react";
import { db } from "@/server/db";
import { getContentPage } from "@/features/content/pages";
import { getSetting } from "@/features/content/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { PageHero } from "@/components/site/page-hero";
import { Markdown } from "@/components/site/markdown";
import { Reveal } from "@/components/site/reveal";
import { UnitsSection } from "@/components/home/units-section";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Sobre a Nova Direção",
  description: "Mais de 20 anos em direção automotiva. Fábrica em Itapevi/SP, loja em Candeias, Jaboatão dos Guararapes/PE, e atendimento em todo o Brasil.",
  alternates: { canonical: "/sobre" },
};

const values = [
  { icon: Award, title: "Qualidade", text: "Peças que entregam desempenho e durabilidade." },
  { icon: Handshake, title: "Confiança", text: "Relacionamento transparente com cada cliente." },
  { icon: ShieldCheck, title: "Segurança", text: "Direção é item de segurança: tratamos com seriedade." },
  { icon: Target, title: "Atendimento especializado", text: "Equipe técnica que entende do assunto." },
];

export default async function AboutPage() {
  const [page, units, contact] = await Promise.all([getContentPage("sobre"), db.unit.findMany({ orderBy: { sortOrder: "asc" } }), getSetting("contact")]);
  if (!page) notFound();
  const wa = whatsappLink(contact.whatsapp, "Olá! Conheci a Nova Direção pelo site e gostaria de falar com um especialista.");

  return (
    <>
      <PageHero title={page.title} text="Mais de 20 anos de experiência em direção automotiva, com estrutura em São Paulo e Pernambuco." crumbs={[{ label: "Sobre" }]} />

      <section className="py-16 sm:py-20">
        <div className="container-site grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <Reveal><Markdown>{page.body}</Markdown></Reveal>
          <div className="space-y-4">
            <Reveal delay={0.05} className="on-dark relative overflow-hidden rounded-3xl bg-navy-900 p-8 text-white">
              <div className="bg-blueprint absolute inset-0" />
              <Image src="/brand/icon-512.png" alt="" width={220} height={220} className="pointer-events-none absolute -bottom-10 -right-10 size-52 opacity-25" aria-hidden />
              <p className="relative font-display text-7xl font-extrabold italic leading-none text-white">+20</p>
              <p className="relative mt-2 text-white/75">anos de experiência no segmento de direção automotiva</p>
            </Reveal>
            <div className="grid grid-cols-2 gap-4">
              <Reveal delay={0.1} className="rounded-3xl border border-line bg-surface p-6">
                <Factory className="size-7 text-navy-900" />
                <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-ink-soft">Fábrica</p>
                <p className="mt-1 font-display text-xl font-bold italic text-navy-900">Itapevi / SP</p>
              </Reveal>
              <Reveal delay={0.15} className="rounded-3xl border border-line bg-surface p-6">
                <Store className="size-7 text-navy-900" />
                <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-ink-soft">Loja física</p>
                <p className="mt-1 font-display text-xl font-bold italic text-navy-900">Jaboatão / PE</p>
              </Reveal>
            </div>
            <Reveal delay={0.2} className="rounded-3xl border border-line p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">Atuação</p>
              <p className="mt-1 font-display text-2xl font-bold italic text-navy-900">Todo o território nacional</p>
              <p className="mt-2 text-sm text-ink-soft">Oficinas, distribuidores, lojistas e consumidores.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="bg-surface py-16 sm:py-20">
        <div className="container-site">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">Nossa missão</p>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">Oferecer qualidade, confiança, segurança e atendimento especializado.</h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.06} className="rounded-2xl border border-line bg-white p-6">
                <v.icon className="size-7 text-cta" />
                <h3 className="mt-4 font-sans text-lg font-semibold">{v.title}</h3>
                <p className="mt-1.5 text-sm text-ink-soft">{v.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <UnitsSection units={units} />

      <section className="pb-20">
        <div className="container-site">
          <Reveal className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-line bg-surface p-8 sm:flex-row sm:items-center sm:p-10">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">Precisa de ajuda para encontrar a peça?</h2>
              <p className="mt-2 text-ink-soft">Fale com um especialista da Nova Direção.</p>
            </div>
            <a href={wa} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" data-track-source="sobre" className="inline-flex h-14 shrink-0 items-center gap-2 rounded-xl bg-cta px-7 font-semibold text-white hover:bg-cta-hover">
              <MessageCircle className="size-5" /> Fale com um especialista
            </a>
          </Reveal>
        </div>
      </section>
    </>
  );
}
