import { NextResponse, type NextRequest } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { can } from "@/server/permissions";
import { audit } from "@/server/audit";
import { resolveRange, rangeText } from "@/features/analytics/periods";
import { REPORTS, buildReport, type ReportType } from "@/features/reports/reports";
import { toCsv, toXlsx } from "@/features/reports/export";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session || session.user.active === false) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  if (!can(role, "reports.view")) return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  const sp = req.nextUrl.searchParams;
  const type = sp.get("tipo") as ReportType;
  if (!REPORTS.some((r) => r[0] === type)) return NextResponse.json({ error: "Relatório inválido" }, { status: 400 });
  const format = sp.get("formato") === "csv" ? "csv" : "xlsx";
  const range = resolveRange(sp.get("periodo") ?? undefined, sp.get("de") ?? undefined, sp.get("ate") ?? undefined);
  const report = await buildReport(type, range);
  const label = type === "anual" ? "Todos os anos" : `${range.label}: ${rangeText(range)}`;

  await audit({ userId: session.user.id, action: "report.export", entity: "Report", entityId: type, after: { format, period: label, rows: report.rows.length } });

  const stamp = new Date().toISOString().slice(0, 10);
  const name = `nova-direcao-${type}-${stamp}.${format}`;
  const body = format === "csv" ? toCsv(report) : new Uint8Array(await toXlsx(report, label));
  return new NextResponse(body, {
    headers: {
      "Content-Type": format === "csv" ? "text/csv; charset=utf-8" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
