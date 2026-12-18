import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { buildReport, type ReportType } from "@/lib/reports";
import { dayKey, type Period } from "@/lib/report-utils";

export const metadata: Metadata = { title: "Admin · Reports" };
export const dynamic = "force-dynamic";

const TYPES: [ReportType, string][] = [["sales", "Sales (daily / weekly / monthly / yearly)"], ["best_sellers", "Best-selling products"], ["inventory", "Product inventory"], ["customers", "Customer activity"], ["orders", "Order statistics"], ["payments", "Payment transactions"]];

export default async function AdminReports({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const liveCfg = await db.paymentConfiguration.findUnique({ where: { mode: "LIVE" } });
  const type = TYPES.find(([t]) => t === sp.type)?.[0] ?? "sales";
  const period = (["day", "week", "month", "year"] as const).find((p) => p === sp.period) ?? "day";
  const mode = sp.mode === "DEMO" || sp.mode === "LIVE" ? sp.mode : liveCfg?.isEnabled ? "LIVE" : "DEMO";
  const from = sp.from ?? dayKey(new Date(Date.now() - 29 * 86_400_000));
  const to = sp.to ?? dayKey(new Date());
  const report = await buildReport(type, { from, to, period: period as Period, mode });
  const q = (format: string) => `/api/admin/reports?${new URLSearchParams({ type, period, mode, from, to, format })}`;
  const field = "rounded-lg border border-white/10 bg-ink px-3 py-2 text-sm";
  const show = (v: string | number | null, kind?: string) => (v === null ? "" : typeof v === "number" ? (kind === "money" ? formatETB(v).replace("ETB ", "") : v.toLocaleString()) : v);

  return (
    <div>
      <h1 className="gold-text mb-5 text-3xl font-bold">Reports</h1>
      <form className="mb-6 grid gap-3 rounded-xl border border-gold/20 bg-ink-2 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <select name="type" defaultValue={type} className={`${field} lg:col-span-2`}>{TYPES.map(([t, l]) => <option key={t} value={t}>{l}</option>)}</select>
        <select name="period" defaultValue={period} className={field} title="Used by the sales report"><option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option><option value="year">Yearly</option></select>
        <select name="mode" defaultValue={mode} className={field}><option value="LIVE">Live payments</option><option value="DEMO">Demo (test) payments</option></select>
        <input type="date" name="from" defaultValue={from} className={field} /><input type="date" name="to" defaultValue={to} className={field} />
        <button className="btn-gold rounded-lg py-2 sm:col-span-2 lg:col-span-6">Show report</button>
      </form>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold">{report.title}</h2><p className="text-sm text-muted">{report.subtitle} · {report.rows.length} rows</p></div>
        <div className="flex gap-2">
          <a href={q("xlsx")} className="rounded-lg border border-gold px-4 py-2 text-sm text-gold hover:bg-gold/10">⬇ Excel</a>
          <a href={q("pdf")} className="rounded-lg border border-gold px-4 py-2 text-sm text-gold hover:bg-gold/10">⬇ PDF</a>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr>{report.columns.map((c) => <th key={c.key} className={`p-3 ${c.kind ? "text-right" : ""}`}>{c.label}</th>)}</tr></thead>
          <tbody>
            {report.rows.slice(0, 100).map((row, i) => (
              <tr key={i} className="border-t border-white/5">{report.columns.map((c) => <td key={c.key} className={`p-3 ${c.kind ? "text-right" : ""}`}>{show(row[c.key] ?? null, c.kind)}</td>)}</tr>
            ))}
            {report.rows.length === 0 && <tr><td colSpan={report.columns.length} className="p-8 text-center text-muted">No data for this period.</td></tr>}
            {report.totals && <tr className="border-t border-gold/40 font-bold text-gold">{report.columns.map((c) => <td key={c.key} className={`p-3 ${c.kind ? "text-right" : ""}`}>{show(report.totals![c.key] ?? null, c.kind)}</td>)}</tr>}
          </tbody>
        </table>
      </div>
      {report.rows.length > 100 && <p className="mt-2 text-xs text-muted">Showing the first 100 rows. Export to see all {report.rows.length}.</p>}
      <p className="mt-3 text-xs text-muted">PDF exports show non-Latin text (e.g. Amharic) as “?”. Use Excel for full Unicode. Dates use Ethiopian local time (UTC+3).</p>
    </div>
  );
}
