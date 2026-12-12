"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Granularity } from "@/features/analytics/periods";

/** Paleta validada (scripts/validate_palette.js): azul da marca clareado + verde de ação. Sem vermelho. */
export const SERIES_COLORS = ["#1f5fa8", "#16a34a"] as const;

type Row = Record<string, number | string>;
type Series = { key: string; label: string; money?: boolean };

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function bucketLabel(iso: string, g: Granularity, long = false) {
  const [y, m, d] = iso.split("-");
  if (g === "year") return y;
  if (g === "month") return `${MONTHS[Number(m) - 1]}/${long ? y : y.slice(2)}`;
  if (g === "week") return `${long ? "Semana de " : ""}${d}/${m}${long ? `/${y}` : ""}`;
  return long ? `${d}/${m}/${y}` : `${d}/${m}`;
}

const fmt = (v: number, money?: boolean) =>
  money ? (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : v.toLocaleString("pt-BR");

function ChartTooltip({ active, payload, label, series, granularity }: { active?: boolean; payload?: { dataKey?: unknown; value?: unknown; color?: string }[]; label?: string | number; series: Series[]; granularity: Granularity }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-ink">{bucketLabel(String(label), granularity, true)}</p>
      {payload.map((p) => {
        const s = series.find((x) => x.key === p.dataKey);
        return (
          <p key={String(p.dataKey)} className="flex items-center gap-2 text-ink-soft">
            <span className="inline-block size-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
            {s?.label}: <span className="font-semibold text-ink">{fmt(Number(p.value), s?.money)}</span>
          </p>
        );
      })}
    </div>
  );
}

/** Evolução no tempo. Linha para tendências contínuas, barras para contagens por período. */
export function TrendChart({ data, series, granularity, kind = "line", height = 260 }: { data: Row[]; series: Series[]; granularity: Granularity; kind?: "line" | "bar"; height?: number }) {
  const empty = data.every((r) => series.every((s) => !Number(r[s.key])));
  const axis = { stroke: "#94a3b8", fontSize: 11, tickLine: false, axisLine: false } as const;
  const common = (
    <>
      <CartesianGrid vertical={false} stroke="#e8edf3" />
      <XAxis dataKey="bucket" tickFormatter={(v) => bucketLabel(String(v), granularity)} minTickGap={18} {...axis} />
      <YAxis allowDecimals={false} width={series.some((s) => s.money) ? 88 : 36} tickFormatter={(v) => (series[0]?.money ? `R$ ${(Number(v) / 100).toLocaleString("pt-BR", { notation: "compact" })}` : Number(v).toLocaleString("pt-BR", { notation: "compact" }))} {...axis} />
      <Tooltip content={<ChartTooltip series={series} granularity={granularity} />} cursor={kind === "bar" ? { fill: "#f1f5f9" } : { stroke: "#94a3b8", strokeDasharray: "3 3" }} />
    </>
  );

  return (
    <div>
      {series.length > 1 ? (
        <ul className="mb-2 flex flex-wrap gap-4 text-xs text-ink-soft">
          {series.map((s, i) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded" style={{ background: SERIES_COLORS[i] }} aria-hidden />
              {s.label}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="relative" style={{ height }}>
        {empty ? (
          <p className="absolute inset-0 z-10 flex items-center justify-center text-sm text-ink-soft">Ainda não há dados neste período.</p>
        ) : null}
        <ResponsiveContainer width="100%" height="100%">
          {kind === "bar" ? (
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={data.length > 40 ? 1 : "20%"}>
              {common}
              {series.map((s, i) => (
                <Bar key={s.key} dataKey={s.key} fill={SERIES_COLORS[i]} radius={[4, 4, 0, 0]} maxBarSize={36} />
              ))}
            </BarChart>
          ) : (
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              {common}
              {series.map((s, i) => (
                <Line key={s.key} dataKey={s.key} stroke={SERIES_COLORS[i]} strokeWidth={2} dot={data.length <= 14 ? { r: 4, strokeWidth: 2, fill: "#fff" } : false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} type="linear" />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-ink-soft hover:text-ink">Ver tabela</summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-lg border border-line">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-surface">
              <tr>
                <th className="px-3 py-1.5 font-semibold">Período</th>
                {series.map((s) => (
                  <th key={s.key} className="px-3 py-1.5 text-right font-semibold">{s.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={String(r.bucket)} className="border-t border-line">
                  <td className="px-3 py-1">{bucketLabel(String(r.bucket), granularity, true)}</td>
                  {series.map((s) => (
                    <td key={s.key} className="px-3 py-1 text-right tabular-nums">{fmt(Number(r[s.key]), s.money)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
