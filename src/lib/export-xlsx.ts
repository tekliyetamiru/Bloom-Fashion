import ExcelJS from "exceljs";
import type { Report } from "./reports";
import { csvSafe } from "./report-utils";

export async function buildXlsx(r: Report): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Shop admin"; wb.created = new Date();
  const ws = wb.addWorksheet(r.title.slice(0, 30));
  ws.addRow([r.title]).font = { bold: true, size: 14 };
  ws.addRow([r.subtitle]).font = { italic: true, color: { argb: "FF666666" } };
  ws.addRow([]);
  const head = ws.addRow(r.columns.map((c) => c.label));
  head.font = { bold: true, color: { argb: "FF0B0B0B" } };
  head.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD4AF37" } }; });
  const addData = (row: Record<string, string | number | null>, bold = false) => {
    const x = ws.addRow(r.columns.map((c) => csvSafe(row[c.key] ?? null)));
    if (bold) x.font = { bold: true };
  };
  r.rows.forEach((row) => addData(row));
  if (r.totals) addData(r.totals, true);
  r.columns.forEach((c, i) => {
    const col = ws.getColumn(i + 1);
    col.width = Math.min(45, Math.max(c.label.length + 2, ...r.rows.slice(0, 200).map((row) => String(row[c.key] ?? "").length + 2), 10));
    if (c.kind === "money") col.numFmt = "#,##0.00";
    if (c.kind === "int") col.numFmt = "0";
  });
  ws.views = [{ state: "frozen", ySplit: 4 }];
  return Buffer.from(await wb.xlsx.writeBuffer());
}
