import { TZDate } from "@date-fns/tz";

export const TIMEZONE = "America/Recife";

/** Converte "AAAA-MM-DD" (início e fim, inclusivos) em um intervalo [start, end) no fuso da empresa. */
export function parseDayRange(from?: string, to?: string): { start: Date; end: Date } | null {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!from && !to) return null;
  const f = from && re.test(from) ? from : undefined;
  const t = to && re.test(to) ? to : undefined;
  const start = f ? dayStart(f) : new Date(0);
  const end = t ? new Date(dayStart(t).getTime() + 24 * 3600 * 1000) : new Date(Date.now() + 24 * 3600 * 1000);
  return { start, end };
}

export function dayStart(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(new TZDate(y, m - 1, d, 0, 0, 0, TIMEZONE).getTime());
}
