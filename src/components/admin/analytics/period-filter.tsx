"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { PERIODS } from "@/features/analytics/periods";
import { cn } from "@/lib/utils";

const GRANULARITIES = [
  ["day", "Dia"],
  ["week", "Semana"],
  ["month", "Mês"],
  ["year", "Ano"],
] as const;

/** Filtros em uma linha acima dos gráficos. O estado fica na URL para poder ser compartilhado. */
export function PeriodFilter({ period, de, ate, granularity, showGranularity = true }: { period: string; de?: string; ate?: string; granularity?: string; showGranularity?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [from, setFrom] = useState(de ?? "");
  const [to, setTo] = useState(ate ?? "");
  const [custom, setCustom] = useState(period === "personalizado");

  function push(next: Record<string, string | undefined>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    sp.delete("pagina");
    start(() => router.push(`${pathname}?${sp.toString()}`, { scroll: false }));
  }

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border border-line bg-white p-3 sm:flex-row sm:flex-wrap sm:items-center">
      <label className="flex items-center gap-2 text-sm">
        <span className="font-medium text-ink-soft">Período</span>
        <select
          value={custom ? "personalizado" : period}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "personalizado") {
              setCustom(true);
              return;
            }
            setCustom(false);
            push({ periodo: v, de: undefined, ate: undefined });
          }}
          className="h-10 flex-1 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink sm:flex-none"
        >
          {PERIODS.map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>

      {custom ? (
        <form
          className="flex flex-wrap items-center gap-2 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            if (from && to) push({ periodo: "personalizado", de: from, ate: to });
          }}
        >
          <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-lg border border-line px-2" aria-label="Data inicial" required />
          <span className="text-ink-soft">até</span>
          <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-lg border border-line px-2" aria-label="Data final" required />
          <button type="submit" className="h-10 rounded-lg bg-navy-900 px-4 font-semibold text-white hover:bg-navy-800">
            Aplicar
          </button>
        </form>
      ) : null}

      {showGranularity ? (
        <div className="flex items-center gap-2 sm:ml-auto">
          <span className="text-sm font-medium text-ink-soft">Agrupar por</span>
          <div className="inline-flex rounded-lg border border-line p-0.5" role="group" aria-label="Agrupar gráficos por">
            {GRANULARITIES.map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={granularity === k}
                onClick={() => push({ agrupar: k })}
                className={cn(
                  "h-9 rounded-md px-3 text-sm font-medium transition-colors",
                  granularity === k ? "bg-navy-900 text-white" : "text-ink-soft hover:bg-surface",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {pending ? <Loader2 className="size-4 animate-spin text-navy-500" aria-label="Carregando" /> : null}
    </div>
  );
}
