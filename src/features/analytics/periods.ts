import { TZDate } from "@date-fns/tz";
import { TIMEZONE, dayStart } from "@/lib/dates";

export const PERIODS = [
  ["hoje", "Hoje"],
  ["ontem", "Ontem"],
  ["7d", "Últimos 7 dias"],
  ["30d", "Últimos 30 dias"],
  ["mes", "Mês atual"],
  ["mes-anterior", "Mês anterior"],
  ["90d", "Últimos 90 dias"],
  ["ano", "Ano atual"],
  ["ano-anterior", "Ano anterior"],
  ["personalizado", "Personalizado"],
] as const;
export type PeriodKey = (typeof PERIODS)[number][0];

export type Range = { key: PeriodKey; label: string; start: Date; end: Date; prevStart: Date; prevEnd: Date; yoyStart: Date; yoyEnd: Date; days: number };

const DAY = 86_400_000;

function todayParts() {
  const now = new TZDate(Date.now(), TIMEZONE);
  return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
}
const at = (y: number, m: number, d: number) => new Date(new TZDate(y, m, d, 0, 0, 0, TIMEZONE).getTime());

/** Resolve o período no fuso America/Recife. Intervalos são [start, end). */
export function resolveRange(key?: string, de?: string, ate?: string): Range {
  const { y, m, d } = todayParts();
  const today = at(y, m, d);
  const tomorrow = at(y, m, d + 1);
  let k = (PERIODS.find((p) => p[0] === key)?.[0] ?? "30d") as PeriodKey;
  let start: Date, end: Date, prevStart: Date, prevEnd: Date;

  switch (k) {
    case "hoje": start = today; end = tomorrow; break;
    case "ontem": start = at(y, m, d - 1); end = today; break;
    case "7d": start = at(y, m, d - 6); end = tomorrow; break;
    case "90d": start = at(y, m, d - 89); end = tomorrow; break;
    case "mes": start = at(y, m, 1); end = tomorrow; break;
    case "mes-anterior": start = at(y, m - 1, 1); end = at(y, m, 1); break;
    case "ano": start = at(y, 0, 1); end = tomorrow; break;
    case "ano-anterior": start = at(y - 1, 0, 1); end = at(y, 0, 1); break;
    case "personalizado": {
      const re = /^\d{4}-\d{2}-\d{2}$/;
      if (de && re.test(de) && ate && re.test(ate) && de <= ate) {
        start = dayStart(de);
        end = new Date(dayStart(ate).getTime() + DAY);
        break;
      }
      k = "30d";
      start = at(y, m, d - 29); end = tomorrow; break;
    }
    default: start = at(y, m, d - 29); end = tomorrow;
  }

  // Período anterior comparável
  if (k === "mes") { prevStart = at(y, m - 1, 1); prevEnd = at(y, m - 1, d + 1); }
  else if (k === "mes-anterior") { prevStart = at(y, m - 2, 1); prevEnd = at(y, m - 1, 1); }
  else if (k === "ano") { prevStart = at(y - 1, 0, 1); prevEnd = at(y - 1, m, d + 1); }
  else if (k === "ano-anterior") { prevStart = at(y - 2, 0, 1); prevEnd = at(y - 1, 0, 1); }
  else { const len = end.getTime() - start.getTime(); prevStart = new Date(start.getTime() - len); prevEnd = start; }

  // Mesmo período do ano anterior
  const shiftYear = (dt: Date) => { const t = new TZDate(dt.getTime(), TIMEZONE); return at(t.getFullYear() - 1, t.getMonth(), t.getDate()); };

  return {
    key: k,
    label: PERIODS.find((p) => p[0] === k)![1],
    start, end, prevStart, prevEnd,
    yoyStart: shiftYear(start), yoyEnd: shiftYear(end),
    days: Math.round((end.getTime() - start.getTime()) / DAY),
  };
}

export type Granularity = "day" | "week" | "month" | "year";
export function defaultGranularity(days: number): Granularity {
  if (days <= 62) return "day";
  if (days <= 190) return "week";
  if (days <= 800) return "month";
  return "year";
}

const GRANS: Granularity[] = ["day", "week", "month", "year"];

/** Lê os filtros de período da URL (?periodo=&de=&ate=&agrupar=). */
export function readFilters(sp: Record<string, string | string[] | undefined>) {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const range = resolveRange(one("periodo"), one("de"), one("ate"));
  const g = one("agrupar") as Granularity | undefined;
  let granularity = g && GRANS.includes(g) ? g : defaultGranularity(range.days);
  // Evita séries gigantes (ex.: agrupar por dia em 2 anos)
  if (granularity === "day" && range.days > 400) granularity = "month";
  return { range, granularity, de: one("de"), ate: one("ate") };
}

export function rangeText(r: Range) {
  const f = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: TIMEZONE });
  return `${f(r.start)} a ${f(new Date(r.end.getTime() - 1))}`;
}
