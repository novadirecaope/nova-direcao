"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowRight, MessageCircle, Search } from "lucide-react";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";

type FeaturedMini = { slug: string; name: string; code: string; priceCents: number | null; imageUrl: string | null; category: string } | null;

const ROTATING = ["hidráulica", "mecânica", "elétrica"];
const ORBIT = ["Caixas hidráulicas", "Bombas", "Caixas elétricas", "Kits e reparos", "Caixas mecânicas", "Reservatórios"];
const ease = [0.22, 1, 0.36, 1] as const;

function Counter({ to, prefix = "" }: { to: number; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const controls = animate(0, to, {
      duration: 1.8,
      delay: 0.5,
      ease: "easeOut",
      onUpdate: (v) => { if (ref.current) ref.current.textContent = `${prefix}${Math.round(v)}`; },
    });
    return () => controls.stop();
  }, [to, prefix]);
  return <span ref={ref}>{prefix}0</span>;
}

export function Hero({
  title,
  subtitle,
  imageUrl,
  whatsappHref,
  featured,
  highlights,
}: {
  highlights: { title: string; text: string }[];
  title: string;
  subtitle: string;
  imageUrl: string;
  whatsappHref: string;
  featured: FeaturedMini;
}) {
  const router = useRouter();
  const [word, setWord] = useState(0);
  const [q, setQ] = useState("");

  useEffect(() => {
    const t = setInterval(() => setWord((w) => (w + 1) % ROTATING.length), 2400);
    return () => clearInterval(t);
  }, []);

  // Parallax suave seguindo o mouse
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const wheelRotate = useTransform(sx, [-1, 1], [-14, 14]);
  const cardX = useTransform(sx, [-1, 1], [-14, 14]);
  const cardY = useTransform(sy, [-1, 1], [-10, 10]);
  const chipX = useTransform(sx, [-1, 1], [10, -10]);

  function onMove(e: React.MouseEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/produtos?q=${encodeURIComponent(term)}` : "/produtos");
  }

  return (
    <section onMouseMove={onMove} className="relative overflow-hidden bg-surface">
      {/* Fundo: grid técnico + brilhos suaves */}
      <div className="bg-blueprint-light pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]" aria-hidden />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -left-40 top-10 size-[520px] rounded-full bg-brand-red/10 blur-3xl"
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-40 bottom-0 size-[560px] rounded-full bg-navy-500/15 blur-3xl"
        animate={{ x: [0, -40, 0], y: [0, -20, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="container-site relative grid items-center gap-12 pb-16 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-24 lg:pt-20">
        <div>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className="eyebrow">
            Especialistas em direção automotiva
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease }}
            className="mt-5 font-display text-[2.6rem] font-bold italic leading-[1.02] text-navy-900 sm:text-6xl lg:text-[4.1rem]"
          >
            {title}
          </motion.h1>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-4 flex items-center gap-3 font-display text-xl font-semibold text-ink-soft sm:text-2xl"
          >
            <span>Caixas de direção</span>
            <span className="relative inline-flex h-[1.7em] min-w-[8.5ch] items-center justify-center overflow-hidden rounded-lg bg-brand-red px-3 text-white">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={ROTATING[word]}
                  initial={{ y: "110%" }}
                  animate={{ y: "0%" }}
                  exit={{ y: "-110%" }}
                  transition={{ duration: 0.45, ease }}
                  className="block italic leading-[1.7em]"
                >
                  {ROTATING[word]}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>

          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2, ease }} className="mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
            {subtitle}
          </motion.p>

          {/* Busca rápida */}
          <motion.form
            onSubmit={onSearch}
            role="search"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease }}
            className="mt-8 flex max-w-xl items-center gap-2 rounded-2xl border border-line bg-white p-2 shadow-[var(--shadow-card)] focus-within:border-navy-900 focus-within:ring-4 focus-within:ring-navy-900/10"
          >
            <Search className="ml-2 size-5 shrink-0 text-ink-soft" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Busque por peça, código ou veículo"
              aria-label="Buscar produtos"
              className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-soft/70 focus:outline-none"
            />
            <button type="submit" className="h-11 shrink-0 rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white transition hover:bg-navy-800 sm:px-5">
              Buscar
            </button>
          </motion.form>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.4, ease }} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/produtos" size="lg">Conheça nossos produtos <ArrowRight className="size-4" /></ButtonLink>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" data-track-source="hero" className={buttonClasses("outline", "lg")}>
              <MessageCircle className="size-4" /> Fale com um especialista
            </a>
          </motion.div>

          {/* Diferenciais */}
          <motion.ul initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.1, delayChildren: 0.6 } } }} className="mt-10 grid gap-3 sm:max-w-xl sm:grid-cols-3">
            {highlights.map((h, i) => {
              // "+20 anos" vira contador animado; demais títulos aparecem como texto
              const m = h.title.match(/^(\+?)(\d+)(.*)$/);
              return (
                <motion.li key={i} variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }} className="flex items-baseline gap-3 border-l-2 border-brand-red pl-3 sm:block">
                  <p className="shrink-0 font-display text-lg font-bold italic leading-tight text-navy-900 sm:text-2xl">
                    {m ? <><Counter to={Number(m[2])} prefix={m[1]} />{m[3]}</> : h.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-ink-soft sm:text-sm">{h.text}</p>
                </motion.li>
              );
            })}
          </motion.ul>
        </div>

        {/* Visual dinâmico */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.15, ease }}
          className="relative mx-auto aspect-square w-full max-w-[340px] sm:max-w-[460px] lg:max-w-[540px]"
        >
          <div className="on-dark absolute inset-[6%] overflow-hidden rounded-[2.5rem] bg-navy-900 shadow-[0_50px_100px_-40px_rgb(2_38_70/0.75)]">
            <div className="bg-blueprint absolute inset-0" />
            <div className="bg-diagonals absolute inset-0" />
            {imageUrl ? <Image src={imageUrl} alt="Caixa de direção" fill priority sizes="540px" className="object-cover opacity-90" /> : null}
            <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-navy-950/70" />
          </div>

          {/* Anéis e chips orbitando */}
          <motion.div className="absolute inset-[14%] rounded-full border border-dashed border-white/25" animate={{ rotate: 360 }} transition={{ duration: 50, repeat: Infinity, ease: "linear" }}>
            {ORBIT.map((label, i) => {
              const angle = (i / ORBIT.length) * Math.PI * 2;
              return (
                <motion.span
                  key={label}
                  className="absolute hidden -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/20 bg-navy-800/90 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur sm:block"
                  style={{ left: `${50 + 50 * Math.cos(angle)}%`, top: `${50 + 50 * Math.sin(angle)}%` }}
                  animate={{ rotate: -360 }}
                  transition={{ duration: 50, repeat: Infinity, ease: "linear" }}
                >
                  {label}
                </motion.span>
              );
            })}
          </motion.div>

          {!imageUrl ? (
            <motion.div style={{ rotate: wheelRotate }} className="absolute inset-[30%]">
              <motion.div animate={{ rotate: [0, -8, 6, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} className="relative h-full w-full overflow-hidden rounded-full">
                <Image src="/brand/icon-512.png" alt="" fill priority sizes="240px" className="object-contain" />
              </motion.div>
            </motion.div>
          ) : null}

          {/* Card flutuante: produto em destaque */}
          {featured ? (
            <motion.div style={{ x: cardX, y: cardY }} className="absolute -left-2 bottom-[4%] w-56 sm:-left-6 sm:w-64">
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
                <Link href={`/produtos/${featured.slug}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-[var(--shadow-card-hover)] transition hover:border-navy-900">
                  <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface">
                    {featured.imageUrl ? <Image src={featured.imageUrl} alt="" fill sizes="56px" className="object-cover" /> : <Image src="/brand/icon-512.png" alt="" width={56} height={56} className="rounded-xl" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-brand-red-dark">Destaque</span>
                    <span className="block truncate text-sm font-semibold text-navy-900">{featured.name}</span>
                    <span className="block font-display text-base font-bold text-navy-900">{formatPrice(featured.priceCents)}</span>
                  </span>
                </Link>
              </motion.div>
            </motion.div>
          ) : null}

          <motion.div style={{ x: chipX }} className="absolute -right-1 top-[8%] sm:-right-4">
            <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} className="rounded-2xl border border-line bg-white px-4 py-3 shadow-[var(--shadow-card-hover)]">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
                <span className="relative flex size-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>
                Atendimento
              </p>
              <p className="font-display text-lg font-bold italic leading-tight text-navy-900">Todo o Brasil</p>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Faixa de categorias em movimento */}
      <div className="relative border-y border-line bg-white py-4">
        <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-10 whitespace-nowrap hover:[animation-play-state:paused]">
          {[...ORBIT, "Óleos hidráulicos", "Outros componentes", ...ORBIT, "Óleos hidráulicos", "Outros componentes"].map((c, i) => (
            <span key={i} className="flex items-center gap-10 font-display text-lg font-semibold italic text-navy-900/80">
              {c}
              <span className="h-[3px] w-6 -skew-x-12 rounded-full bg-brand-red" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
