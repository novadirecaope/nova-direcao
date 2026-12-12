"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, ShoppingCart, MessageCircle } from "lucide-react";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Início" },
  { href: "/produtos", label: "Produtos" },
  { href: "/sobre", label: "Sobre" },
  { href: "/#unidades", label: "Unidades" },
  { href: "/politica-de-trocas-e-garantia", label: "Trocas e garantia" },
];

export function SiteHeader({ whatsappHref }: { whatsappHref: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Fecha o menu mobile ao trocar de página
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 bg-navy-900 transition-shadow duration-300",
        scrolled && "shadow-[0_10px_30px_-12px_rgb(1_26_49/0.6)]",
      )}
    >
      <div className="container-site flex h-16 items-center justify-between gap-4 lg:h-20">
        <Logo priority className="h-11 lg:h-14" />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Principal">
          {links.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href.replace("/#", "/x"));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "relative rounded-lg px-3.5 py-2 text-sm font-medium transition",
                  active ? "text-white" : "text-white/70 hover:text-white",
                )}
              >
                {l.label}
                {active ? (
                  <motion.span layoutId="nav-underline" className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-brand-red" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            data-track="whatsapp_click"
            data-track-source="header"
            className="hidden items-center gap-2 rounded-xl bg-brand-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-red-dark md:inline-flex"
          >
            <MessageCircle className="size-4" /> Fale com um especialista
          </a>
          <Link
            href="/carrinho"
            className="relative grid size-11 place-items-center rounded-xl text-white transition hover:bg-white/10"
            aria-label="Carrinho"
          >
            <ShoppingCart className="size-5" />
            <span data-cart-count className="absolute right-1 top-1 hidden min-w-5 rounded-full bg-brand-red px-1 text-center text-[11px] font-bold leading-5" />
          </Link>
          <button
            className="grid size-11 place-items-center rounded-xl text-white transition hover:bg-white/10 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.nav
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="bg-blueprint fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col bg-navy-900 px-5 pb-8 pt-4 lg:hidden"
            aria-label="Menu"
          >
            <ul className="flex-1 space-y-1">
              {links.map((l, i) => (
                <motion.li key={l.href} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }}>
                  <Link href={l.href} className="flex items-center justify-between border-b border-white/10 py-4 font-display text-2xl font-semibold text-white">
                    {l.label}
                    <span className="h-[3px] w-6 rounded-full bg-brand-red" />
                  </Link>
                </motion.li>
              ))}
            </ul>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-track="whatsapp_click"
              data-track-source="menu-mobile"
              className="flex h-14 items-center justify-center gap-2 rounded-xl bg-brand-red text-base font-semibold text-white"
            >
              <MessageCircle className="size-5" /> Fale com um especialista
            </a>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
