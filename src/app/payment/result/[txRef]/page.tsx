import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CancelPaymentButton } from "@/components/CancelPaymentButton";
import { PayButton } from "@/components/PayButton";
import { requireUser } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { availableModes, settlePayment } from "@/lib/payments";

export const metadata: Metadata = { title: "Payment result" };
export const dynamic = "force-dynamic";

export default async function PaymentResult({ params }: { params: Promise<{ txRef: string }> }) {
  const user = await requireUser("/payments");
  const txRef = decodeURIComponent((await params).txRef);
  const load = () => db.payment.findFirst({ where: { txRef, order: { userId: user.id } }, include: { order: true } });

  let p = await load(); // scoped to the signed-in customer
  if (!p) notFound();
  // The redirect back from Chapa proves nothing; ask Chapa (server-side) before showing a result.
  let note: string | undefined;
  if (p.status !== "SUCCESS") {
    const r = await settlePayment(txRef);
    note = r.message;
    p = (await load())!;
  }
  const modes = await availableModes();
  const demo = p.mode === "DEMO";

  const view = {
    SUCCESS: { icon: "✅", title: "Payment successful", color: "text-green-400", text: "Thank you! Your payment was verified and your order is confirmed." },
    FAILED: { icon: "❌", title: "Payment failed", color: "text-red-400", text: p.failureReason?.startsWith("VERIFICATION") ? "We couldn't match this payment to your order. Our team has been notified." : "The payment did not go through. You have not been charged for this attempt." },
    CANCELLED: { icon: "⚠️", title: "Payment cancelled", color: "text-yellow-400", text: "This payment attempt was cancelled. You can try again below." },
    PENDING: { icon: "⏳", title: "Payment not completed yet", color: "text-yellow-400", text: note ?? "We haven't received confirmation from Chapa. If you just paid, wait a moment and check again." },
    REFUNDED: { icon: "↩️", title: "Payment refunded", color: "text-blue-400", text: "This payment was refunded." },
  }[p.status];

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-2xl border border-gold/30 bg-ink-2 p-8 text-center">
        {demo && <p className="mb-4 inline-block rounded bg-yellow-500/90 px-3 py-1 text-xs font-bold text-black">DEMO PAYMENT — TEST MODE</p>}
        <p className="text-5xl">{view.icon}</p>
        <h1 className={`mt-3 text-2xl font-bold ${view.color}`}>{view.title}</h1>
        <p className="mt-2 text-sm text-muted">{view.text}</p>
        <dl className="mt-6 space-y-1 text-left text-sm">
          <div className="flex justify-between"><dt className="text-muted">Order</dt><dd>{p.order.orderNumber}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Amount</dt><dd>{formatETB(p.amountEtb)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Reference</dt><dd className="break-all text-right text-xs">{p.txRef}</dd></div>
          {p.chapaRef && <div className="flex justify-between gap-4"><dt className="text-muted">Chapa ref</dt><dd className="break-all text-right text-xs">{p.chapaRef}</dd></div>}
        </dl>

        {p.status === "PENDING" && (
          <div className="mt-6 space-y-3">
            <Link href={`/payment/result/${encodeURIComponent(txRef)}`} className="btn-gold block rounded-lg py-2.5">Check again</Link>
            <CancelPaymentButton txRef={p.txRef} />
          </div>
        )}
        {(p.status === "FAILED" || p.status === "CANCELLED") && p.order.status !== "CANCELLED" && <PayButton orderId={p.orderId} modes={modes} />}
        <div className="mt-6 flex justify-center gap-4 text-sm">
          <Link href={`/orders/${p.orderId}`} className="text-gold underline">View order</Link>
          <Link href="/products" className="text-gold underline">Keep shopping</Link>
        </div>
      </div>
    </main>
  );
}
