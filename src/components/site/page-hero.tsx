import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function PageHero({ title, text, crumbs }: { title: string; text?: string; crumbs: { href?: string; label: string }[] }) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-surface">
      <div className="bg-blueprint-light pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
      <div className="container-site relative py-10 sm:py-14">
        <nav aria-label="Navegação estrutural" className="flex flex-wrap items-center gap-1 text-xs text-ink-soft">
          <Link href="/" className="hover:text-navy-900">Início</Link>
          {crumbs.map((c) => (
            <span key={c.label} className="flex items-center gap-1">
              <ChevronRight className="size-3" />
              {c.href ? <Link href={c.href} className="hover:text-navy-900">{c.label}</Link> : <span className="text-navy-900">{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 className="mt-4 text-3xl font-bold italic sm:text-5xl">{title}</h1>
        {text ? <p className="mt-3 max-w-2xl text-ink-soft sm:text-lg">{text}</p> : null}
      </div>
    </section>
  );
}
