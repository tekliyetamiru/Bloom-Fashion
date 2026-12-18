import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Payment history" };
export const dynamic = "force-dynamic";

const color: Record<string, string> = { SUCCESS: "text-green-400", FAILED: "text-red-400", CANCELLED: "text-yellow-400", PENDING: "text-yellow-400", REFUNDED: "text-blue-400" };

export default async function PaymentsPage() {
  const user = await requireUser("/payments");
  const rows = await db.payment.findMany({ where: { order: { userId: user.id } }, orderBy: { createdAt: "desc" }, include: { order: { select: { id: true, orderNumber: true } } } });
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Payment history</h1>
      {rows.length === 0 ? <p className="rounded-xl border border-gold/20 bg-ink-2 p-10 text-center text-muted">No payments yet.</p> : (
        <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="p-3">Date</th><th>Order</th><th>Amount</th><th>Mode</th><th>Status</th><th>Reference</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t border-white/5">
                  <td className="p-3">{p.createdAt.toLocaleDateString("en-GB")}</td>
                  <td><Link href={`/orders/${p.order.id}`} className="text-gold">{p.order.orderNumber}</Link></td>
                  <td>{formatETB(p.amountEtb)}</td>
                  <td>{p.mode === "DEMO" ? <span className="rounded bg-yellow-500/90 px-2 py-0.5 text-[10px] font-bold text-black">DEMO</span> : "Live"}</td>
                  <td className={`font-semibold ${color[p.status]}`}>{p.status}</td>
                  <td className="max-w-[220px] break-all pr-3 text-xs text-muted">{p.txRef}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
