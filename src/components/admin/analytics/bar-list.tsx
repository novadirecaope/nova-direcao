import { cn } from "@/lib/utils";

export type BarItem = { label: string; sub?: string; value: number; display?: string; extra?: string };

/** Ranking em barras horizontais com valor visível em cada linha (identidade nunca só pela cor). */
export function BarList({ items, empty = "Ainda não há dados neste período.", color = "bg-[#1f5fa8]" }: { items: BarItem[]; empty?: string; color?: string }) {
  if (!items.length) return <p className="py-8 text-center text-sm text-ink-soft">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ol className="space-y-2.5">
      {items.map((it, idx) => (
        <li key={`${it.label}-${idx}`} className="group" title={`${it.label}: ${it.display ?? it.value.toLocaleString("pt-BR")}${it.extra ? ` · ${it.extra}` : ""}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink">
              {it.label}
              {it.sub ? <span className="ml-1.5 text-xs text-ink-soft">{it.sub}</span> : null}
            </span>
            <span className="shrink-0 tabular-nums font-semibold text-ink">
              {it.display ?? it.value.toLocaleString("pt-BR")}
              {it.extra ? <span className="ml-1.5 text-xs font-normal text-ink-soft">{it.extra}</span> : null}
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface">
            <div className={cn("h-2 rounded-full transition-opacity group-hover:opacity-80", color)} style={{ width: `${Math.max((it.value / max) * 100, 2)}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Panel({ title, description, children, className, action }: { title: string; description?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("rounded-xl border border-line bg-white p-4 sm:p-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-ink-soft">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
