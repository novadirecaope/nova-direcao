import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { growth } from "@/features/analytics/metrics-shared";
import { cn } from "@/lib/utils";

export type KpiFormat = "number" | "money" | "percent";

export function formatKpi(value: number, format: KpiFormat) {
  if (format === "money") return (value / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  if (format === "percent") return (value * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
  return value.toLocaleString("pt-BR");
}

function Delta({ current, previous, label, invert }: { current: number; previous: number; label: string; invert?: boolean }) {
  const g = growth(current, previous);
  if (g === null) return <span className="text-xs text-ink-soft">{label}: sem base</span>;
  const up = g > 0;
  const flat = Math.abs(g) < 0.0005;
  const good = invert ? !up : up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", flat ? "text-ink-soft" : good ? "text-emerald-700" : "text-amber-700")}>
      <Icon className="size-3.5" aria-hidden />
      {(g * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1, signDisplay: "exceptZero" })}%
      <span className="font-normal text-ink-soft">{label}</span>
    </span>
  );
}

/** Cartão de indicador com comparação ao período anterior e ao mesmo período do ano anterior. */
export function KpiCard({
  label,
  value,
  previous,
  yoy,
  format = "number",
  hint,
  invert,
}: {
  label: string;
  value: number;
  previous?: number;
  yoy?: number;
  format?: KpiFormat;
  hint?: string;
  invert?: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-white p-4" title={hint}>
      <p className="text-xs font-medium text-ink-soft sm:text-sm">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-bold text-navy-900 sm:text-[1.7rem]">{formatKpi(value, format)}</p>
      {previous !== undefined || yoy !== undefined ? (
        <div className="mt-1.5 flex flex-col gap-0.5">
          {previous !== undefined ? <Delta current={value} previous={previous} label="vs. anterior" invert={invert} /> : null}
          {yoy !== undefined ? <Delta current={value} previous={yoy} label="vs. ano passado" invert={invert} /> : null}
        </div>
      ) : null}
    </div>
  );
}
