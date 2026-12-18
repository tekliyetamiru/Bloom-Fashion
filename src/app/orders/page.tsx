import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { statusStyle } from "@/lib/order-status";

export const metadata: Metadata = { title: "My orders" };
export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await requireUser("/orders");
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { items: true, payments: { orderBy: { createdAt: "desc" }, take: 1 } } });
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">My orders</h1>
      {orders.length === 0 ? (
        <div className="rounded-xl border border-gold/20 bg-ink-2 p-12 text-center">
          <p className="text-5xl">📦</p><p className="mt-3 font-semibold">No orders yet</p>
          <Link href="/products" className="btn-gold mt-6 inline-block rounded-lg px-6 py-2.5">Start shopping</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-xl border border-gold/20 bg-ink-2 p-4 transition hover:border-gold/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{o.orderNumber}</p>
                  <p className="text-sm text-muted">{o.createdAt.toLocaleDateString("en-GB")} · {o.items.reduce((s, i) => s + i.quantity, 0)} item(s) · Payment: {o.payments[0]?.status ?? "UNPAID"}</p>
                </div>
                <div className="text-right">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[o.status]}`}>{o.status}</span>
                  <p className="mt-1 font-bold text-gold">{formatETB(o.totalEtb)}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
