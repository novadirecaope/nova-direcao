"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export type HomeBanner = { id: string; title: string; subtitle: string | null; imageUrl: string; mobileImageUrl: string | null; linkUrl: string | null; linkLabel: string | null };

/** Carrossel de banners editáveis no painel. Some quando não há banners ativos. */
export function BannerCarousel({ banners }: { banners: HomeBanner[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = banners.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, paused]);

  if (!n) return null;
  const b = banners[i % n];
  const external = b.linkUrl?.startsWith("http");

  return (
    <section className="bg-white py-8 sm:py-10" aria-roledescription="carrossel" aria-label="Destaques">
      <div className="container-site">
        <div
          className="relative overflow-hidden rounded-2xl bg-navy-900 shadow-lg"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div className="relative aspect-[4/5] sm:aspect-[16/7]">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div key={b.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
                {b.mobileImageUrl ? <Image src={b.mobileImageUrl} alt="" fill sizes="100vw" className="object-cover sm:hidden" priority={i === 0} /> : null}
                <Image src={b.imageUrl} alt="" fill sizes="(min-width: 1280px) 1200px, 100vw" className={b.mobileImageUrl ? "hidden object-cover sm:block" : "object-cover"} priority={i === 0} />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/30 to-transparent sm:bg-gradient-to-r sm:from-navy-950/85 sm:via-navy-950/40" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:inset-y-0 sm:flex sm:max-w-xl sm:flex-col sm:justify-center sm:p-12">
                  <h2 className="font-display text-2xl font-bold italic text-white sm:text-4xl">{b.title}</h2>
                  {b.subtitle ? <p className="mt-2 text-sm text-white/85 sm:text-base">{b.subtitle}</p> : null}
                  {b.linkUrl ? (
                    <Link
                      href={b.linkUrl}
                      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                      className="mt-5 inline-flex h-12 w-fit items-center gap-2 rounded-xl bg-cta px-6 font-semibold text-white shadow-lg shadow-cta/30 transition hover:bg-cta-hover"
                    >
                      {b.linkLabel || "Saiba mais"} <ArrowRight className="size-4" />
                    </Link>
                  ) : null}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          {n > 1 ? (
            <>
              <button type="button" onClick={() => setI((v) => (v - 1 + n) % n)} className="absolute left-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy-900 shadow hover:bg-white sm:grid" aria-label="Banner anterior"><ChevronLeft className="size-5" /></button>
              <button type="button" onClick={() => setI((v) => (v + 1) % n)} className="absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy-900 shadow hover:bg-white sm:grid" aria-label="Próximo banner"><ChevronRight className="size-5" /></button>
              <div className="absolute right-4 top-4 flex gap-1.5 sm:bottom-4 sm:top-auto">
                {banners.map((x, k) => (
                  <button key={x.id} type="button" onClick={() => setI(k)} aria-label={`Banner ${k + 1}`} aria-current={k === i} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-white" : "w-2 bg-white/50"}`} />
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
