import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Report } from "./reports";
import { pdfSafe } from "./report-utils";

const W = 841.89, H = 595.28, M = 36, ROW = 16, SIZE = 8;

export async function buildPdf(r: Report): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const gold = rgb(0.83, 0.69, 0.22), dark = rgb(0.05, 0.05, 0.05);

  const fmt = (v: string | number | null, kind?: string) =>
    v === null || v === undefined ? "" : typeof v === "number" ? (kind === "money" ? v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v.toLocaleString("en-US")) : pdfSafe(v);
  const fit = (t: string, w: number, f = font) => { let s = t; while (s.length > 1 && f.widthOfTextAtSize(s, SIZE) > w - 6) s = s.slice(0, -1); return s === t ? s : s.slice(0, -1) + "…"; };

  // column widths from content, scaled to the page
  const usable = W - 2 * M;
  const want = r.columns.map((c) => Math.min(34, Math.max(c.label.length, ...r.rows.slice(0, 100).map((row) => fmt(row[c.key] ?? null, c.kind).length), 6)));
  const sum = want.reduce((a, b) => a + b, 0);
  const widths = want.map((w) => (w / sum) * usable);
  const xs = widths.map((_, i) => M + widths.slice(0, i).reduce((a, b) => a + b, 0));

  let page = pdf.addPage([W, H]);
  let y = H - M;
  const header = () => {
    page.drawRectangle({ x: M, y: y - ROW + 4, width: usable, height: ROW, color: gold });
    r.columns.forEach((c, i) => page.drawText(fit(pdfSafe(c.label), widths[i], bold), { x: xs[i] + 3, y: y - ROW + 8, size: SIZE, font: bold, color: dark }));
    y -= ROW;
  };

  page.drawText(pdfSafe(r.title), { x: M, y: y - 14, size: 16, font: bold, color: dark });
  page.drawText(pdfSafe(r.subtitle), { x: M, y: y - 30, size: 9, font, color: rgb(0.4, 0.4, 0.4) });
  page.drawLine({ start: { x: M, y: y - 38 }, end: { x: W - M, y: y - 38 }, thickness: 1.5, color: gold });
  y -= 50;
  header();

  const drawRow = (row: Record<string, string | number | null>, shade: boolean, isBold = false) => {
    if (y - ROW < M + 20) { page = pdf.addPage([W, H]); y = H - M; header(); }
    if (shade) page.drawRectangle({ x: M, y: y - ROW + 4, width: usable, height: ROW, color: rgb(0.95, 0.95, 0.95) });
    r.columns.forEach((c, i) => {
      const t = fit(fmt(row[c.key] ?? null, c.kind), widths[i], isBold ? bold : font);
      const right = c.kind === "money" || c.kind === "int";
      const tx = right ? xs[i] + widths[i] - 3 - (isBold ? bold : font).widthOfTextAtSize(t, SIZE) : xs[i] + 3;
      page.drawText(t, { x: tx, y: y - ROW + 8, size: SIZE, font: isBold ? bold : font, color: dark });
    });
    y -= ROW;
  };
  r.rows.forEach((row, i) => drawRow(row, i % 2 === 1));
  if (r.rows.length === 0) page.drawText("No data for this period.", { x: M, y: y - 12, size: 10, font, color: rgb(0.4, 0.4, 0.4) });
  if (r.totals) drawRow(r.totals, false, true);

  const pages = pdf.getPages();
  pages.forEach((p, i) => p.drawText(`Generated ${new Date().toISOString().slice(0, 10)} · Page ${i + 1} of ${pages.length}`, { x: M, y: 16, size: 7, font, color: rgb(0.5, 0.5, 0.5) }));
  return pdf.save();
}
