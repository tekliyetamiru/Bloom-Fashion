import Link from "next/link";
import type { Metadata } from "next";
import { DashboardCharts } from "@/components/admin/DashboardCharts";
import { requireAdmin } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Dashboard" };
export const dynamic = "force-dynamic";

const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const liveCfg = await db.paymentConfiguration.findUnique({ where: { mode: "LIVE" } });
  const mode = sp.mode === "DEMO" || sp.mode === "LIVE" ? sp.mode : liveCfg?.isEnabled ? "LIVE" : "DEMO";
  const since = new Date(Date.now() - 29 * 86_400_000);

  const [customers, products, activeProducts, stockSum, orders, byStatus, payAgg, paid30, lowCandidates, topRows] = await Promise.all([
    db.user.count({ where: { role: { name: "CUSTOMER" } } }),
    db.product.count(),
    db.product.count({ where: { isActive: true } }),
    db.product.aggregate({ where: { isActive: true }, _sum: { stock: true } }),
    db.order.count(),
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    db.payment.groupBy({ by: ["status"], where: { mode }, _count: { _all: true }, _sum: { amountEtb: true } }),
    db.payment.findMany({ where: { mode, status: "SUCCESS", verifiedAt: { gte: since } }, select: { amountEtb: true, verifiedAt: true } }),
    db.product.findMany({ where: { isActive: true, stock: { lte: 50 } }, select: { id: true, name: true, stock: true, lowStockLevel: true }, orderBy: { stock: "asc" } }),
    db.orderItem.groupBy({ by: ["productId"], where: { order: { status: { not: "CANCELLED" } } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
  ]);

  const low = lowCandidates.filter((p) => p.stock <= p.lowStockLevel);
  const st = (s: string) => byStatus.find((x) => x.status === s)?._count._all ?? 0;
  const pay = (s: string) => payAgg.find((x) => x.status === s);
  const topNames = await db.product.findMany({ where: { id: { in: topRows.map((t) => t.productId) } }, select: { id: true, name: true } });

  const days = new Map<string, number>();
  for (let i = 29; i >= 0; i--) days.set(dayKey(new Date(Date.now() - i * 86_400_000)), 0);
  for (const p of paid30) { const k = dayKey(p.verifiedAt!); if (days.has(k)) days.set(k, (days.get(k) ?? 0) + Number(p.amountEtb)); }
  const sales = [...days].map(([day, revenue]) => ({ day: day.slice(5), revenue }));

  const cards: [string, string | number, string?][] = [
    ["Customers", customers], ["Products", `${activeProducts} / ${products}`, "active / total"], ["Units in stock", stockSum._sum.stock ?? 0],
    ["Total orders", orders], ["Pending orders", st("PENDING")], ["Completed orders", st("DELIVERED")],
    [`Revenue (${mode})`, formatETB(pay("SUCCESS")?._sum.amountEtb ?? 0)], ["Successful payments", pay("SUCCESS")?._count._all ?? 0],
    ["Pending payments", pay("PENDING")?._count._all ?? 0], ["Failed payments", pay("FAILED")?._count._all ?? 0], ["Low-stock products", low.length],
    ["Cancelled orders", st("CANCELLED")],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="gold-text text-3xl font-bold">Dashboard</h1><p className="text-sm text-muted">Signed in as {admin.email} ({admin.role.name})</p></div>
        <div className="flex gap-2 text-sm">
          {(["LIVE", "DEMO"] as const).map((m) => <Link key={m} href={`/admin?mode=${m}`} className={`rounded-full border px-4 py-1.5 ${mode === m ? "border-gold bg-gold text-ink" : "border-gold/30"}`}>{m === "LIVE" ? "Live payments" : "Demo payments"}</Link>)}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, value, sub]) => (
          <div key={label} className="rounded-xl border border-gold/20 bg-ink-2 p-4">
            <p className="text-xs text-muted">{label}</p><p className="mt-1 text-2xl font-bold text-gold">{value}</p>{sub && <p className="text-[11px] text-muted">{sub}</p>}
          </div>
        ))}
      </div>

      <DashboardCharts
        sales={sales}
        statuses={["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => ({ status: s.slice(0, 4), count: st(s) }))}
        top={topRows.map((t) => ({ name: (topNames.find((n) => n.id === t.productId)?.name ?? "—").slice(0, 18), qty: t._sum.quantity ?? 0 }))}
      />

      <section className="rounded-xl border border-gold/20 bg-ink-2 p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Low-stock products</h2><Link href="/admin/inventory?filter=low" className="text-sm text-gold">Manage stock →</Link></div>
        {low.length === 0 ? <p className="text-sm text-muted">All products are well stocked. 🎉</p> : (
          <ul className="divide-y divide-white/10 text-sm">
            {low.slice(0, 8).map((p) => <li key={p.id} className="flex justify-between py-2"><span>{p.name}</span><span className={p.stock === 0 ? "text-red-400" : "text-orange-400"}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</span></li>)}
          </ul>
        )}
      </section>
    </div>
  );
}
