import "server-only";
import ExcelJS from "exceljs";
import { TZDate } from "@date-fns/tz";
import { TIMEZONE } from "@/lib/dates";
import type { Report } from "./reports";

/** CSV no padrão do Excel brasileiro: separador ";", vírgula decimal e BOM UTF-8. */
export function toCsv(r: Report): string {
  const esc = (s: string) => (/[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const cell = (v: unknown, t?: string) => {
    if (v === null || v === undefined) return "";
    if (t === "money") return (Number(v) / 100).toFixed(2).replace(".", ",");
    if (t === "percent") return (Number(v) * 100).toFixed(1).replace(".", ",");
    if (t === "date" && v instanceof Date) return v.toLocaleString("pt-BR", { timeZone: TIMEZONE }).replace(", ", " ");
    const s = String(v);
    // Evita injeção de fórmulas ao abrir no Excel
    return esc(/^[=+\-@]/.test(s) ? `'${s}` : s);
  };
  const head = r.columns.map((c) => esc(c.label + (c.type === "money" ? " (R$)" : c.type === "percent" ? " (%)" : ""))).join(";");
  const lines = r.rows.map((row) => r.columns.map((c) => cell(row[c.key], c.type)).join(";"));
  return "﻿" + [head, ...lines].join("\r\n");
}

export async function toXlsx(r: Report, periodLabel: string): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Nova Direção";
  wb.created = new Date();
  const ws = wb.addWorksheet(r.title.slice(0, 31), { views: [{ state: "frozen", ySplit: 3 }] });
  ws.addRow([r.title]).font = { bold: true, size: 14, color: { argb: "FF022646" } };
  ws.addRow([periodLabel]).font = { color: { argb: "FF46566B" } };
  const header = ws.addRow(r.columns.map((c) => c.label));
  header.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF022646" } };
    c.alignment = { vertical: "middle" };
  });
  for (const row of r.rows) {
    ws.addRow(
      r.columns.map((c) => {
        const v = row[c.key];
        if (v === null || v === undefined) return null;
        if (c.type === "money") return Number(v) / 100;
        // Excel não tem fuso: grava a data/hora local de Recife
        if (c.type === "date" && v instanceof Date) { const t = new TZDate(v.getTime(), TIMEZONE); return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate(), t.getHours(), t.getMinutes())); }
        return v;
      }),
    );
  }
  r.columns.forEach((c, i) => {
    const col = ws.getColumn(i + 1);
    col.width = Math.min(Math.max(c.label.length + 4, c.key === "produtos" || c.key === "produto" ? 40 : 14), 60);
    if (c.type === "money") col.numFmt = '"R$" #,##0.00';
    if (c.type === "percent") col.numFmt = "0.0%";
    if (c.type === "number") col.numFmt = "#,##0";
    if (c.type === "date") col.numFmt = "dd/mm/yyyy hh:mm";
  });
  if (r.rows.length) ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: r.columns.length } };
  return Buffer.from(await wb.xlsx.writeBuffer());
}
