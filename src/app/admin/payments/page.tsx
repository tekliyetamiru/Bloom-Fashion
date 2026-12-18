import Link from "next/link";
import type { Prisma } from "@prisma/client";
import type { Metadata } from "next";
import { ModeToggle, VerifyButton } from "@/components/AdminPaymentTools";
import { requireAdmin } from "@/lib/auth";
import { isConfigured } from "@/lib/chapa";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Payments" };
export const dynamic = "force-dynamic";

const STATUSES = ["PENDING", "SUCCESS", "FAILED", "CANCELLED", "REFUNDED"] as const;
const color: Record<string, string> = { SUCCESS: "text-green-400", FAILED: "text-red-400", CANCELLED: "text-yellow-400", PENDING: "text-yellow-400", REFUNDED: "text-blue-400" };

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ mode?: string; status?: string; from?: string; to?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const mode = sp.mode === "LIVE" ? "LIVE" : "DEMO"; // demo and live histories are kept apart
  const status = STATUSES.find((s) => s === sp.status);
  const from = sp.from ? new Date(sp.from) : undefined;
  const to = sp.to ? new Date(new Date(sp.to).getTime() + 86_400_000) : undefined;
  const where: Prisma.PaymentWhereInput = { mode, ...(status ? { status } : {}), ...(from || to ? { createdAt: { ...(from && !isNaN(+from) ? { gte: from } : {}), ...(to && !isNaN(+to) ? { lt: to } : {}) } } : {}) };

  const [rows, cfg, sums] = await Promise.all([
    db.payment.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { order: { select: { orderNumber: true, shipName: true, user: { select: { email: true } } } } } }),
    db.paymentConfiguration.findMany(),
    db.payment.groupBy({ by: ["status"], where: { mode }, _count: { _all: true }, _sum: { amountEtb: true } }),
  ]);
  const enabled = (m: "DEMO" | "LIVE") => !!cfg.find((c) => c.mode === m)?.isEnabled;
  const s = (st: string) => sums.find((x) => x.status === st);
  const field = "rounded-lg border border-white/10 bg-ink px-3 py-2 text-sm";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/admin" className="text-sm text-gold">← Dashboard</Link>
      <h1 className="gold-text mt-1 text-3xl font-bold">Payments</h1>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <ModeToggle mode="DEMO" enabled={enabled("DEMO")} configured={isConfigured("DEMO")} />
        <ModeToggle mode="LIVE" enabled={enabled("LIVE")} configured={isConfigured("LIVE")} />
      </div>

      <div className="mt-8 flex gap-2">
        {(["DEMO", "LIVE"] as const).map((m) => (
          <Link key={m} href={`/admin/payments?mode=${m}`} className={`rounded-full border px-4 py-1.5 text-sm ${mode === m ? "border-gold bg-gold text-ink" : "border-gold/30"}`}>{m === "DEMO" ? "Demo transactions" : "Live transactions"}</Link>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Successful", "SUCCESS"], ["Pending", "PENDING"], ["Failed", "FAILED"], ["Cancelled", "CANCELLED"]].map(([label, st]) => (
          <div key={st} className="rounded-xl border border-gold/20 bg-ink-2 p-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="text-2xl font-bold text-gold">{s(st)?._count._all ?? 0}</p>
            <p className="text-xs text-muted">{formatETB(s(st)?._sum.amountEtb ?? 0)}</p>
          </div>
        ))}
      </div>

      <form className="mt-5 flex flex-wrap gap-2">
        <input type="hidden" name="mode" value={mode} />
        <select name="status" defaultValue={status ?? ""} className={field}><option value="">All statuses</option>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
        <input type="date" name="from" defaultValue={sp.from} className={field} />
        <input type="date" name="to" defaultValue={sp.to} className={field} />
        <button className="btn-gold rounded-lg px-4 text-sm">Filter</button>
      </form>

      <div className="mt-5 overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="p-3">Date</th><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th><th>Reference</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted">No {mode.toLowerCase()} transactions found.</td></tr>}
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-white/5 align-top">
                <td className="p-3 whitespace-nowrap">{p.createdAt.toLocaleString("en-GB")}</td>
                <td>{p.order.orderNumber}</td>
                <td className="text-xs">{p.order.shipName}<br /><span className="text-muted">{p.order.user.email}</span></td>
                <td>{formatETB(p.amountEtb)}</td>
                <td className={`font-semibold ${color[p.status]}`}>{p.status}{p.failureReason && <span className="block text-[10px] font-normal text-muted">{p.failureReason}</span>}</td>
                <td className="max-w-[200px] break-all text-xs text-muted">{p.txRef}{p.chapaRef && <><br />Chapa: {p.chapaRef}</>}</td>
                <td className="pr-3">{p.status !== "SUCCESS" && <VerifyButton paymentId={p.id} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
