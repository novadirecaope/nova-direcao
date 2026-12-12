import { ArrowRight, MessageCircle, Award, Truck, Wrench } from "lucide-react";
import { getSetting } from "@/features/content/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { Reveal } from "@/components/site/reveal";

const highlightIcons = [Award, Truck, Wrench];

export default async function HomePage() {
  const [home, contact] = await Promise.all([getSetting("home"), getSetting("contact")]);
  const wa = whatsappLink(contact.whatsapp, "Olá! Vim pelo site da Nova Direção e gostaria de falar com um especialista.");

  return (
    <section className="on-dark relative overflow-hidden bg-navy-900 text-white">
      <div className="bg-blueprint pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -right-40 top-1/2 size-[640px] -translate-y-1/2 rounded-full border border-white/5" aria-hidden />
      <div className="pointer-events-none absolute -right-20 top-1/2 size-[420px] -translate-y-1/2 rounded-full border border-white/5" aria-hidden />
      <div className="container-site relative py-20 sm:py-28 lg:py-32">
        <Reveal>
          <p className="eyebrow">Nova Direção</p>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-5 max-w-3xl font-display text-4xl font-bold italic leading-[1.05] text-white sm:text-6xl">
            {home.heroTitle}
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75">{home.heroSubtitle}</p>
        </Reveal>
        <Reveal delay={0.24}>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/produtos" size="lg">
              Conheça nossos produtos <ArrowRight className="size-4" />
            </ButtonLink>
            <a href={wa} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" data-track-source="hero" className={buttonClasses("light", "lg")}>
              <MessageCircle className="size-4" /> Fale com um especialista
            </a>
          </div>
        </Reveal>
        <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3">
          {home.highlights.map((h, i) => {
            const Icon = highlightIcons[i] ?? Award;
            return (
              <Reveal key={h.title} delay={0.3 + i * 0.08} className="bg-navy-900/90 p-6 backdrop-blur">
                <Icon className="size-6 text-brand-red" />
                <p className="mt-4 font-display text-2xl font-bold italic text-white">{h.title}</p>
                <p className="mt-1 text-sm text-white/65">{h.text}</p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
