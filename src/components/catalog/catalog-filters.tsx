"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Search, SlidersHorizontal, X, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Facets = {
  categories: { name: string; slug: string; _count: { products: number } }[];
  brands: { name: string; slug: string }[];
  makes: string[];
  models: string[];
};

export function CatalogSearchBar({ initial }: { initial?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(initial ?? "");
  const [pending, start] = useTransition();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const sp = new URLSearchParams(params.toString());
        if (q.trim()) sp.set("q", q.trim()); else sp.delete("q");
        sp.delete("pagina");
        start(() => router.push(`${pathname}?${sp.toString()}`));
      }}
      className="flex items-center gap-2 rounded-2xl border border-line bg-white p-2 shadow-[var(--shadow-card)] focus-within:border-navy-900 focus-within:ring-4 focus-within:ring-navy-900/10"
    >
      <Search className="ml-2 size-5 shrink-0 text-ink-soft" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Nome da peça, código ou veículo (ex.: Gol 2012)"
        aria-label="Buscar produtos"
        className="h-11 min-w-0 flex-1 bg-transparent text-[15px] focus:outline-none"
      />
      <button type="submit" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white hover:bg-navy-800 sm:px-6">
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : null} Buscar
      </button>
    </form>
  );
}

export function CatalogFilters({ facets, fixedCategory }: { facets: Facets; fixedCategory?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function set(key: string, value: string | null) {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value); else sp.delete(key);
    if (key === "montadora") sp.delete("modelo");
    sp.delete("pagina");
    start(() => router.push(`${pathname}?${sp.toString()}`, { scroll: false }));
  }

  const active = ["categoria", "marca", "montadora", "modelo", "ano"].filter((k) => params.get(k)).length;
  const years = Array.from({ length: new Date().getFullYear() + 1 - 1980 + 1 }, (_, i) => String(new Date().getFullYear() + 1 - i));

  const body = (
    <div className="space-y-7">
      {!fixedCategory ? (
        <FilterGroup title="Categoria">
          <Option active={!params.get("categoria")} onClick={() => set("categoria", null)}>Todas</Option>
          {facets.categories.map((c) => (
            <Option key={c.slug} active={params.get("categoria") === c.slug} onClick={() => set("categoria", c.slug)} count={c._count.products}>
              {c.name}
            </Option>
          ))}
        </FilterGroup>
      ) : null}

      <FilterGroup title="Veículo">
        <div className="space-y-2">
          <select aria-label="Montadora" value={params.get("montadora") ?? ""} onChange={(e) => set("montadora", e.target.value || null)} className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-navy-900 focus:outline-none">
            <option value="">Montadora</option>
            {facets.makes.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select aria-label="Modelo" value={params.get("modelo") ?? ""} onChange={(e) => set("modelo", e.target.value || null)} disabled={!params.get("montadora")} className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-navy-900 focus:outline-none disabled:bg-surface disabled:text-ink-soft">
            <option value="">{params.get("montadora") ? "Modelo" : "Escolha a montadora"}</option>
            {facets.models.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select aria-label="Ano" value={params.get("ano") ?? ""} onChange={(e) => set("ano", e.target.value || null)} className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-navy-900 focus:outline-none">
            <option value="">Ano</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </FilterGroup>

      {facets.brands.length > 0 ? (
        <FilterGroup title="Marca">
          <Option active={!params.get("marca")} onClick={() => set("marca", null)}>Todas</Option>
          {facets.brands.map((b) => (
            <Option key={b.slug} active={params.get("marca") === b.slug} onClick={() => set("marca", b.slug)}>{b.name}</Option>
          ))}
        </FilterGroup>
      ) : null}

      {active > 0 ? (
        <button
          type="button"
          onClick={() => start(() => router.push(params.get("q") ? `${pathname}?q=${encodeURIComponent(params.get("q")!)}` : pathname, { scroll: false }))}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 underline-offset-4 hover:underline"
        >
          <X className="size-4" /> Limpar filtros
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      <aside className={cn("hidden lg:block", pending && "opacity-60 transition-opacity")} aria-label="Filtros">{body}</aside>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-navy-900 lg:hidden"
      >
        <SlidersHorizontal className="size-4" /> Filtros {active > 0 ? <span className="grid size-5 place-items-center rounded-full bg-navy-900 text-[11px] text-white">{active}</span> : null}
      </button>

      <AnimatePresence>
        {open ? (
          <>
            <motion.div className="fixed inset-0 z-50 bg-navy-950/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div
              role="dialog"
              aria-label="Filtros"
              className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] lg:hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold">Filtros</h2>
                <button type="button" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full bg-surface" aria-label="Fechar"><X className="size-5" /></button>
              </div>
              {body}
              <button type="button" onClick={() => setOpen(false)} className="mt-6 h-12 w-full rounded-xl bg-navy-900 font-semibold text-white">Ver resultados</button>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <select
      aria-label="Ordenar"
      value={params.get("ordem") ?? ""}
      onChange={(e) => {
        const sp = new URLSearchParams(params.toString());
        if (e.target.value) sp.set("ordem", e.target.value); else sp.delete("ordem");
        sp.delete("pagina");
        router.push(`${pathname}?${sp.toString()}`, { scroll: false });
      }}
      className="h-11 rounded-xl border border-line bg-white px-3 text-sm focus:border-navy-900 focus:outline-none"
    >
      <option value="">Relevância</option>
      <option value="menor-preco">Menor preço</option>
      <option value="maior-preco">Maior preço</option>
      <option value="nome">Nome (A–Z)</option>
    </select>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 font-display text-xs font-semibold uppercase tracking-[0.18em] text-ink-soft">{title}</h3>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Option({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition",
        active ? "bg-navy-900 font-semibold text-white" : "text-ink hover:bg-surface",
      )}
    >
      <span>{children}</span>
      {count != null ? <span className={cn("text-xs", active ? "text-white/70" : "text-ink-soft")}>{count}</span> : null}
    </button>
  );
}
