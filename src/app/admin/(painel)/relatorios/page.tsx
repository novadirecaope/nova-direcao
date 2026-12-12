import Link from "next/link";
import { Download, FileSpreadsheet } from "lucide-react";
import { requirePermission } from "@/server/permissions";
import { PageHeader } from "@/components/admin/page-header";
import { PeriodFilter } from "@/components/admin/analytics/period-filter";
import { Card } from "@/components/ui/card";
import { readFilters, rangeText } from "@/features/analytics/periods";
import { REPORTS, buildReport, formatCell, type ReportType } from "@/features/reports/reports";
import { cn } from "@/lib/utils";

export const metadata = { title: "Relatórios" };
const PREVIEW = 50;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission("reports.view");
  const sp = await searchParams;
  const { range, de, ate } = readFilters(sp);
  const type = (REPORTS.find((r) => r[0] === sp.tipo)?.[0] ?? "pedidos") as ReportType;
  const report = await buildReport(type, range);

  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ periodo: range.key, ...(de ? { de } : {}), ...(ate ? { ate } : {}), tipo: type, ...extra });
    return p.toString();
  };

  return (
    <>
      <PageHeader title="Relatórios" description="Escolha o relatório e o período. A prévia mostra as primeiras linhas; a exportação traz tudo." />
      <PeriodFilter period={range.key} de={de} ate={ate} showGranularity={false} />

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <nav className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Tipos de relatório">
          {REPORTS.map(([key, label]) => (
            <Link
              key={key}
              href={`/admin/relatorios?${qs({ tipo: key })}`}
              className={cn("whitespace-nowrap rounded-lg border px-3 py-2.5 text-sm font-medium", key === type ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-ink hover:border-navy-500")}
            >
              {label}
            </Link>
          ))}
        </nav>

        <Card className="min-w-0 p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold"><FileSpreadsheet className="size-5 text-navy-500" /> {report.title}</h2>
              <p className="text-sm text-ink-soft">{report.description} {type === "anual" ? "Todos os anos com dados." : `${range.label}: ${rangeText(range)}.`} {report.rows.length.toLocaleString("pt-BR")} linha(s).</p>
              {report.personalData ? <p className="mt-1 text-xs text-amber-700">Contém dados pessoais de clientes. Compartilhe apenas com quem precisa (LGPD). A exportação fica registrada na auditoria.</p> : null}
            </div>
            <div className="flex shrink-0 gap-2">
              <a href={`/api/admin/relatorios?${qs({ formato: "xlsx" })}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-cta px-4 text-sm font-semibold text-white hover:bg-cta-hover"><Download className="size-4" /> Excel</a>
              <a href={`/api/admin/relatorios?${qs({ formato: "csv" })}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-4 text-sm font-semibold text-navy-900 hover:bg-surface"><Download className="size-4" /> CSV</a>
            </div>
          </div>

          {report.rows.length ? (
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-max text-sm">
                <thead className="bg-surface text-left text-xs text-ink-soft">
                  <tr>{report.columns.map((c) => <th key={c.key} className={cn("px-3 py-2 font-semibold", c.type && c.type !== "text" && c.type !== "date" ? "text-right" : "")}>{c.label}</th>)}</tr>
                </thead>
                <tbody>
                  {report.rows.slice(0, PREVIEW).map((row, i) => (
                    <tr key={i} className="border-t border-line">
                      {report.columns.map((c) => (
                        <td key={c.key} className={cn("max-w-[320px] truncate px-3 py-2", c.type && c.type !== "text" && c.type !== "date" ? "text-right tabular-nums" : "")}>{formatCell(row[c.key], c.type)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-ink-soft">Sem dados para este relatório no período.</p>
          )}
          {report.rows.length > PREVIEW ? <p className="mt-2 text-xs text-ink-soft">Mostrando {PREVIEW} de {report.rows.length.toLocaleString("pt-BR")} linhas. Exporte para ver todas.</p> : null}
        </Card>
      </div>
    </>
  );
}
