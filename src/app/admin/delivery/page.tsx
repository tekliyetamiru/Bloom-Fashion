import Link from "next/link";
import type { Metadata } from "next";
import { deleteZone, saveZone } from "@/app/actions/sales";
import { ActionButton, ActionForm, Field, inputCls } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Delivery" };
export const dynamic = "force-dynamic";

export default async function AdminDelivery({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin();
  const { edit } = await searchParams;
  const [zones, pending, delivered] = await Promise.all([
    db.deliveryZone.findMany({ orderBy: { feeEtb: "asc" }, include: { _count: { select: { orders: true } } } }),
    db.order.findMany({ where: { status: { in: ["CONFIRMED", "PROCESSING", "SHIPPED"] } }, orderBy: { createdAt: "asc" }, include: { delivery: true } }),
    db.order.findMany({ where: { status: "DELIVERED" }, orderBy: { updatedAt: "desc" }, take: 15, include: { delivery: true } }),
  ]);
  const z = zones.find((x) => x.id === edit);
  const card = "rounded-xl border border-gold/20 bg-ink-2 p-5";
  return (
    <div className="space-y-8">
      <h1 className="gold-text text-3xl font-bold">Delivery</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className={card}>
          <h2 className="mb-3 font-semibold">Delivery areas & fees</h2>
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="py-2">Area</th><th>Fee</th><th>Days</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {zones.map((x) => (
                <tr key={x.id} className="border-t border-white/5">
                  <td className="py-2">{x.name}<span className="ml-2 text-xs text-muted">{x._count.orders} orders</span></td><td>{formatETB(x.feeEtb)}</td><td>{x.estimatedDays}</td>
                  <td>{x.isActive ? <span className="text-green-400">Active</span> : <span className="text-muted">Off</span>}</td>
                  <td className="space-x-2 whitespace-nowrap text-right">
                    <Link href={`/admin/delivery?edit=${x.id}`} className="rounded border border-gold/50 px-2.5 py-1 text-xs text-gold hover:bg-gold/10">Edit</Link>
                    <ActionButton action={deleteZone.bind(null, x.id)} label="Delete" tone="red" confirmText={`Remove ${x.name}?`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <div key={z?.id ?? "new"}>
          <ActionForm action={saveZone} submit={z ? "Save area" : "Add area"} className={`space-y-4 ${card}`}>
            <h2 className="font-semibold">{z ? `Edit ${z.name}` : "Add delivery area"}</h2>
            {z && <input type="hidden" name="id" value={z.id} />}
            <Field label="Area / city"><input name="name" defaultValue={z?.name} required className={inputCls} /></Field>
            <Field label="Delivery fee (ETB)"><input name="feeEtb" type="number" min="0" step="0.01" defaultValue={z ? Number(z.feeEtb) : ""} required className={inputCls} /></Field>
            <Field label="Estimated days"><input name="estimatedDays" type="number" min="1" max="30" defaultValue={z?.estimatedDays ?? 2} className={inputCls} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={z?.isActive ?? true} /> Available at checkout</label>
          </ActionForm>
          {z && <Link href="/admin/delivery" className="mt-2 inline-block text-sm text-gold">Cancel editing</Link>}
        </div>
      </div>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Pending deliveries ({pending.length})</h2>
        <table className="w-full text-left text-sm"><tbody>
          {pending.map((o) => <tr key={o.id} className="border-t border-white/5"><td className="py-2"><Link href={`/admin/orders/${o.id}`} className="text-gold">{o.orderNumber}</Link></td><td>{o.shipName}</td><td>{o.shipCity}</td><td>{o.status}</td><td className="text-muted">{o.delivery?.status}{o.delivery?.courierName && ` · ${o.delivery.courierName}`}</td></tr>)}
          {pending.length === 0 && <tr><td className="py-3 text-muted">Nothing waiting for delivery.</td></tr>}
        </tbody></table>
      </section>
      <section className={card}>
        <h2 className="mb-3 font-semibold">Recent delivery history</h2>
        <table className="w-full text-left text-sm"><tbody>
          {delivered.map((o) => <tr key={o.id} className="border-t border-white/5"><td className="py-2"><Link href={`/admin/orders/${o.id}`} className="text-gold">{o.orderNumber}</Link></td><td>{o.shipName}</td><td>{o.shipCity}</td><td className="text-muted">{o.delivery?.deliveredAt?.toLocaleString("en-GB")}</td></tr>)}
          {delivered.length === 0 && <tr><td className="py-3 text-muted">No deliveries completed yet.</td></tr>}
        </tbody></table>
      </section>
    </div>
  );
}
