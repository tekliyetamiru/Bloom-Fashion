import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CancelOrderButton } from "@/components/CancelOrderButton";
import { CancelPaymentButton } from "@/components/CancelPaymentButton";
import { PayButton } from "@/components/PayButton";
import { availableModes } from "@/lib/payments";
import { requireUser } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { statusStyle } from "@/lib/order-status";

export const metadata: Metadata = { title: "Order details" };
export const dynamic = "force-dynamic";

const STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string; pay?: string }> }) {
  const user = await requireUser("/orders");
  const { id } = await params;
  const { placed, pay } = await searchParams;
  // Scoped by userId: customers can only ever load their own orders.
  const o = await db.order.findFirst({ where: { id, userId: user.id }, include: { items: true, payments: { orderBy: { createdAt: "desc" } }, delivery: true, zone: true } });
  if (!o) notFound();
  const modes = await availableModes();

  const paid = o.payments.some((p) => p.status === "SUCCESS");
  const payStatus = paid ? "SUCCESS" : o.payments[0]?.status ?? "UNPAID";
  const cancellable = ["PENDING", "CONFIRMED"].includes(o.status) && !paid;
  const stepIdx = STEPS.indexOf(o.status);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      {placed && (
        <div className="mb-6 rounded-xl border border-green-500/40 bg-green-500/10 p-4 text-green-400">
          🎉 Thank you! Your order <b>{o.orderNumber}</b> has been placed.
        </div>
      )}
      {pay === "failed" && (
        <div className="mb-6 rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-4 text-sm text-yellow-400">
          Your order is saved, but we couldn't open the payment page. Please try the Pay button below.
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/orders" className="text-sm text-gold">← All orders</Link>
          <h1 className="text-3xl font-bold">{o.orderNumber}</h1>
          <p className="text-sm text-muted">Placed {o.createdAt.toLocaleString("en-GB")}</p>
        </div>
        <span className={`rounded-full px-4 py-1.5 text-sm font-semibold ${statusStyle[o.status]}`}>{o.status}</span>
      </div>

      {o.status !== "CANCELLED" && (
        <ol className="mt-6 flex items-center">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${i <= stepIdx ? "bg-gold text-ink" : "bg-ink-2 text-muted"}`}>{i < stepIdx ? "✓" : i + 1}</span>
                <span className="hidden text-[11px] text-muted sm:block">{s[0] + s.slice(1).toLowerCase()}</span>
              </div>
              {i < STEPS.length - 1 && <span className={`mx-1 h-0.5 flex-1 ${i < stepIdx ? "bg-gold" : "bg-white/10"}`} />}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-gold/20 bg-ink-2 p-5">
          <h2 className="mb-3 font-semibold">Delivery</h2>
          <p>{o.shipName}</p><p className="text-sm text-muted">{o.shipPhone}</p>
          <p className="mt-2 text-sm">{o.shipCity}</p><p className="text-sm text-muted">{o.shipAddress}</p>
          <p className="mt-3 text-sm">Status: <b>{o.delivery?.status ?? "PENDING"}</b></p>
          {o.delivery?.trackingNote && <p className="text-sm text-muted">{o.delivery.trackingNote}</p>}
        </section>
        <section className="rounded-xl border border-gold/20 bg-ink-2 p-5">
          <h2 className="mb-3 font-semibold">Payment</h2>
          <p className="text-sm">Status: <b className={payStatus === "SUCCESS" ? "text-green-400" : "text-yellow-400"}>{payStatus}</b></p>
          <ul className="mt-2 space-y-1">
            {o.payments.map((p) => (
              <li key={p.id} className="break-all text-xs text-muted">
                {p.mode === "DEMO" && <span className="mr-1 rounded bg-yellow-500/90 px-1.5 py-0.5 text-[10px] font-bold text-black">DEMO</span>}
                {p.status} · {p.txRef}
                {p.status === "PENDING" && <span className="ml-2"><CancelPaymentButton txRef={p.txRef} /></span>}
              </li>
            ))}
          </ul>
          {!paid && ["PENDING", "CONFIRMED"].includes(o.status) && <PayButton orderId={o.id} modes={modes} />}
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-gold/20 bg-ink-2 p-5">
        <h2 className="mb-3 font-semibold">Items</h2>
        <ul className="divide-y divide-white/10 text-sm">
          {o.items.map((i) => (
            <li key={i.id} className="flex justify-between py-2.5"><span>{i.nameSnapshot}{i.size && ` (${i.size})`} <span className="text-muted">× {i.quantity}</span></span><span>{formatETB(Number(i.unitPriceEtb) * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatETB(o.subtotalEtb)}</dd></div>
          {Number(o.discountEtb) > 0 && <div className="flex justify-between text-green-400"><dt>Discount</dt><dd>− {formatETB(o.discountEtb)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{formatETB(o.deliveryFeeEtb)}</dd></div>
          <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total</dt><dd className="text-gold">{formatETB(o.totalEtb)}</dd></div>
        </dl>
      </section>

      {cancellable && <div className="mt-6"><CancelOrderButton orderId={o.id} /></div>}
    </main>
  );
}
