import assert from "node:assert/strict";
import { test } from "node:test";
import ExcelJS from "exceljs";
import { buildPdf } from "../src/lib/export-pdf";
import { buildXlsx } from "../src/lib/export-xlsx";
import type { Report } from "../src/lib/reports";

const report: Report = {
  title: "Test report", subtitle: "2026-12-01 to 2026-12-31",
  columns: [{ key: "name", label: "Customer" }, { key: "orders", label: "Orders", kind: "int" }, { key: "paid", label: "Paid (ETB)", kind: "money" }],
  rows: [
    { name: "Abebe ሰላም", orders: 3, paid: 12500.5 },
    { name: "=HYPERLINK(\"http://evil\",\"click\")", orders: 1, paid: 99 },
    ...Array.from({ length: 120 }, (_, i) => ({ name: `Customer ${i}`, orders: i, paid: i * 10.25 })),
  ],
  totals: { name: "TOTAL", orders: 500, paid: 99999.99 },
};

test("xlsx export: valid workbook, numeric cells, injection neutralised", async () => {
  const buf = await buildXlsx(report);
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf as unknown as ArrayBuffer);
  const ws = wb.worksheets[0];
  assert.equal(ws.getCell("A4").value, "Customer");           // header row
  assert.equal(ws.getCell("C5").value, 12500.5);               // money stays numeric
  assert.equal(ws.getCell("A5").value, "Abebe ሰላም");           // Unicode preserved in Excel
  assert.equal(ws.getCell("A6").value, "'=HYPERLINK(\"http://evil\",\"click\")");
});

test("pdf export: valid PDF, multi-page, Amharic does not crash", async () => {
  const bytes = await buildPdf(report);
  assert.equal(Buffer.from(bytes.slice(0, 5)).toString(), "%PDF-");
  assert.ok(bytes.length > 2000);
  const empty = await buildPdf({ ...report, rows: [], totals: undefined });
  assert.equal(Buffer.from(empty.slice(0, 5)).toString(), "%PDF-");
});
