import Link from "next/link";
import { notFound } from "next/navigation";
import { markPaymentRefunded, quickOrderStatus, saveDelivery, updateOrderStatus } from "@/app/actions/sales";
import { ActionButton, ActionForm, Field, inputCls } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { NEXT_STATUSES } from "@/lib/order-flow";
import { statusStyle } from "@/lib/order-status";

export const dynamic = "force-dynamic";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const o = await db.order.findUnique({ where: { id }, include: { items: true, payments: { orderBy: { createdAt: "desc" } }, delivery: true, user: true, zone: true, coupon: true } });
  if (!o) notFound();
  const next = NEXT_STATUSES[o.status];
  const paid = o.payments.some((p) => p.status === "SUCCESS");
  const editableDelivery = !["DELIVERED", "CANCELLED"].includes(o.status);
  const card = "rounded-xl border border-gold/20 bg-ink-2 p-5";

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/orders" className="text-sm text-gold">← Orders</Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="gold-text text-3xl font-bold">{o.orderNumber}</h1><p className="text-sm text-muted">{o.createdAt.toLocaleString("en-GB")}</p></div>
          <span className={`rounded-full px-4 py-1.5 text-sm font-semibold ${statusStyle[o.status]}`}>{o.status}</span>
        </div>
      </div>

      {o.status === "PENDING" && (
        <div className={`${card} flex flex-wrap items-center gap-3`}>
          <p className="mr-auto text-sm">This order is waiting for your decision{paid ? " (payment received)." : " (not paid yet)."}</p>
          <ActionButton action={quickOrderStatus.bind(null, o.id, "CONFIRMED")} label="Confirm order" tone="green" />
          <ActionButton action={quickOrderStatus.bind(null, o.id, "CANCELLED")} label="Reject order" tone="red" confirmText="Reject and cancel this order? Stock will be returned." />
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="mb-2 font-semibold">Customer</h2>
          <p>{o.shipName}</p><p className="text-sm text-muted">{o.shipPhone}</p>
          <p className="mt-2 text-sm">Account: <Link href={`/admin/customers/${o.userId}`} className="text-gold">{o.user.email}</Link></p>
          <p className="mt-3 text-sm">{o.shipCity}</p><p className="text-sm text-muted">{o.shipAddress}</p>
          {o.notes && <p className="mt-3 rounded bg-white/5 p-2 text-sm">Note: {o.notes}</p>}
        </section>
        <section className={card}>
          <h2 className="mb-2 font-semibold">Payment</h2>
          {o.payments.length === 0 && <p className="text-sm text-yellow-400">No payment attempts yet.</p>}
          <ul className="space-y-2 text-sm">
            {o.payments.map((p) => (
              <li key={p.id} className="rounded border border-white/10 p-2">
                <p><b className={p.status === "SUCCESS" ? "text-green-400" : p.status === "FAILED" ? "text-red-400" : "text-yellow-400"}>{p.status}</b> · {formatETB(p.amountEtb)} · {p.mode}</p>
                <p className="break-all text-xs text-muted">{p.txRef}{p.chapaRef && ` · Chapa: ${p.chapaRef}`}</p>
                {p.status === "SUCCESS" && o.status === "CANCELLED" && <div className="mt-2"><ActionButton action={markPaymentRefunded.bind(null, p.id)} label="Mark refund as sent" confirmText="Confirm you've already refunded this customer in Chapa?" /></div>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Items</h2>
        <ul className="divide-y divide-white/10 text-sm">
          {o.items.map((i) => <li key={i.id} className="flex justify-between py-2"><span>{i.nameSnapshot}{i.size && ` (${i.size})`} <span className="text-muted">× {i.quantity}</span></span><span>{formatETB(Number(i.unitPriceEtb) * i.quantity)}</span></li>)}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatETB(o.subtotalEtb)}</dd></div>
          {Number(o.discountEtb) > 0 && <div className="flex justify-between text-green-400"><dt>Discount{o.coupon && ` (${o.coupon.code})`}</dt><dd>− {formatETB(o.discountEtb)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Delivery ({o.zone?.name ?? o.shipCity})</dt><dd>{formatETB(o.deliveryFeeEtb)}</dd></div>
          <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total</dt><dd className="text-gold">{formatETB(o.totalEtb)}</dd></div>
        </dl>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 font-semibold">Update status</h2>
          {next.length === 0 ? <p className="text-sm text-muted">This order is {o.status.toLowerCase()} — no further changes.</p> : (
            <ActionForm action={updateOrderStatus} submit="Update status">
              <input type="hidden" name="orderId" value={o.id} />
              <Field label="Move to"><select name="status" className={inputCls}>{next.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Internal note (optional)"><input name="note" className={inputCls} maxLength={300} /></Field>
              {!paid && <p className="text-xs text-yellow-400">Processing and shipping need a verified payment first.</p>}
            </ActionForm>
          )}
        </section>
        <section className={card}>
          <h2 className="mb-3 font-semibold">Delivery</h2>
          {editableDelivery ? (
            <ActionForm action={saveDelivery} submit="Save delivery">
              <input type="hidden" name="orderId" value={o.id} />
              <Field label="Delivery status"><select name="status" defaultValue={o.delivery?.status === "DELIVERED" ? "PENDING" : o.delivery?.status ?? "PENDING"} className={inputCls}>{["PENDING", "ASSIGNED", "IN_TRANSIT", "FAILED"].map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Courier name"><input name="courierName" defaultValue={o.delivery?.courierName ?? ""} className={inputCls} /></Field>
              <Field label="Courier phone"><input name="courierPhone" defaultValue={o.delivery?.courierPhone ?? ""} placeholder="+251…" className={inputCls} /></Field>
              <Field label="Tracking note (customer can see this)"><input name="trackingNote" defaultValue={o.delivery?.trackingNote ?? ""} className={inputCls} /></Field>
            </ActionForm>
          ) : <p className="text-sm text-muted">Delivery status: <b>{o.delivery?.status}</b>{o.delivery?.deliveredAt && ` on ${o.delivery.deliveredAt.toLocaleString("en-GB")}`}</p>}
        </section>
      </div>
    </div>
  );
}
