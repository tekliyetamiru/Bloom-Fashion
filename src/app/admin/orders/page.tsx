import Link from "next/link";
import type { Prisma } from "@prisma/client";
import type { Metadata } from "next";
import { quickOrderStatus } from "@/app/actions/sales";
import { ActionButton } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { statusStyle } from "@/lib/order-status";

export const metadata: Metadata = { title: "Admin · Orders" };
export const dynamic = "force-dynamic";
const PER = 20;
const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const page = Math.max(1, parseInt(sp.page ?? "1") || 1);
  const q = sp.q?.trim();
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ orderNumber: { contains: q, mode: "insensitive" } }, { shipName: { contains: q, mode: "insensitive" } }, { shipPhone: { contains: q } }, { user: { email: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const [orders, total] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { items: { select: { quantity: true } }, payments: { select: { status: true, mode: true } } } }),
    db.order.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const href = (p: number) => `/admin/orders?${new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), page: String(p) })}`;
  const field = "rounded-lg border border-white/10 bg-ink-2 px-3 py-2 text-sm";
  return (
    <div>
      <h1 className="gold-text mb-4 text-3xl font-bold">Orders <span className="text-base text-muted">({total})</span></h1>
      <form className="mb-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Order #, name, phone or email" className={`${field} w-72`} />
        <select name="status" defaultValue={status ?? ""} className={field}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <button className="btn-gold rounded-lg px-4 text-sm">Search</button>
      </form>
      <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="p-3">Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {orders.map((o) => {
              const paid = o.payments.find((p) => p.status === "SUCCESS");
              return (
                <tr key={o.id} className="border-t border-white/5 align-top">
                  <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-medium text-gold">{o.orderNumber}</Link><p className="text-xs text-muted">{o.createdAt.toLocaleString("en-GB")} · {o.items.reduce((s, i) => s + i.quantity, 0)} items</p></td>
                  <td>{o.shipName}<p className="text-xs text-muted">{o.shipPhone} · {o.shipCity}</p></td>
                  <td>{formatETB(o.totalEtb)}</td>
                  <td className={paid ? "text-green-400" : "text-yellow-400"}>{paid ? `Paid${paid.mode === "DEMO" ? " (demo)" : ""}` : o.payments[0]?.status ?? "Unpaid"}</td>
                  <td><span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[o.status]}`}>{o.status}</span></td>
                  <td className="space-x-2 whitespace-nowrap pr-3 text-right">
                    {o.status === "PENDING" && <>
                      <ActionButton action={quickOrderStatus.bind(null, o.id, "CONFIRMED")} label="Confirm" tone="green" />
                      <ActionButton action={quickOrderStatus.bind(null, o.id, "CANCELLED")} label="Reject" tone="red" confirmText="Reject and cancel this order? Stock will be returned." />
                    </>}
                    <Link href={`/admin/orders/${o.id}`} className="rounded border border-gold/50 px-2.5 py-1 text-xs text-gold hover:bg-gold/10">Open</Link>
                  </td>
                </tr>
              );
            })}
            {orders.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && <div className="mt-5 flex justify-center gap-2 text-sm">{page > 1 && <Link href={href(page - 1)} className="rounded border border-gold/30 px-3 py-1.5">← Prev</Link>}<span className="px-3 py-1.5 text-muted">Page {page} of {pages}</span>{page < pages && <Link href={href(page + 1)} className="rounded border border-gold/30 px-3 py-1.5">Next →</Link>}</div>}
    </div>
  );
}
