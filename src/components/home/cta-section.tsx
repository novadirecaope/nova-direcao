import { MessageCircle } from "lucide-react";
import { Reveal } from "@/components/site/reveal";

export function CtaSection({ title, text, whatsappHref }: { title: string; text: string; whatsappHref: string }) {
  return (
    <section className="bg-surface pb-20 sm:pb-24">
      <div className="container-site">
        <Reveal className="on-dark relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-14 text-center sm:px-12 sm:py-20">
          <div className="bg-blueprint pointer-events-none absolute inset-0" aria-hidden />
          <div className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-brand-red/20 blur-3xl" aria-hidden />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-bold italic text-white sm:text-5xl">{title}</h2>
            <p className="mt-4 text-lg text-white/70">{text}</p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-track="whatsapp_click"
              data-track-source="cta-home"
              className="mt-8 inline-flex h-14 items-center gap-2 rounded-xl bg-brand-red px-8 text-base font-semibold text-white shadow-[0_12px_30px_-10px_rgb(253_4_29/0.7)] transition hover:-translate-y-0.5 hover:bg-brand-red-dark"
            >
              <MessageCircle className="size-5" /> Solicitar orçamento pelo WhatsApp
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
