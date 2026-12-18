"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatETB } from "@/lib/currency";
import type { PricedCart } from "@/lib/pricing";

type Zone = { id: string; name: string; fee: number; days: number };
type Modes = { DEMO: boolean; LIVE: boolean };

export function CheckoutForm({ cart, zones, defaults, modes }: { cart: PricedCart; zones: Zone[]; defaults: { fullName: string; phone: string; address: string }; modes: Modes }) {
  const router = useRouter();
  const available = (["LIVE", "DEMO"] as const).filter((m) => modes[m]);
  const [mode, setMode] = useState<"LIVE" | "DEMO" | null>(available[0] ?? null);
  const [f, setF] = useState({ ...defaults, notes: "" });
  const [zoneId, setZoneId] = useState(cart.zone?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ message?: string; fieldErrors?: Record<string, string[]> } | null>(null);
  const fe = (k: string) => err?.fieldErrors?.[k]?.[0];
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  const input = "w-full rounded-lg border border-white/10 bg-ink px-3 py-2 outline-none focus:border-gold";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, zoneId }) });
      const data = await res.json();
      if (!data.ok) { setErr(data); setBusy(false); return; }

      // Order exists now. Start the Chapa payment for it, then hand the customer over to Chapa's checkout.
      if (mode) {
        try {
          const pr = await fetch("/api/payments/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: data.orderId, mode }) });
          const pd = await pr.json();
          if (pd.ok && pd.checkoutUrl) { window.location.href = pd.checkoutUrl; return; }
        } catch { /* fall through to the order page */ }
        router.push(`/orders/${data.orderId}?placed=1&pay=failed`);
      } else {
        router.push(data.redirect);
      }
      router.refresh();
    } catch { setErr({ message: "Network error. Please try again." }); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section className="space-y-4 rounded-xl border border-gold/20 bg-ink-2 p-5">
          <h2 className="text-lg font-semibold">Delivery details</h2>
          <label className="block"><span className="mb-1 block text-sm text-muted">Full name</span>
            <input className={input} value={f.fullName} onChange={set("fullName")} autoComplete="name" />
            {fe("fullName") && <span className="text-xs text-red-400">{fe("fullName")}</span>}</label>
          <label className="block"><span className="mb-1 block text-sm text-muted">Phone number</span>
            <input className={input} value={f.phone} onChange={set("phone")} placeholder="+251911234567 or 0911234567" autoComplete="tel" />
            {fe("phone") && <span className="text-xs text-red-400">{fe("phone")}</span>}</label>
          <label className="block"><span className="mb-1 block text-sm text-muted">Delivery location</span>
            <select className={input} value={zoneId} onChange={(e) => { setZoneId(e.target.value); router.replace(`/checkout?zone=${e.target.value}`, { scroll: false }); }}>
              <option value="">Select city / area</option>
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name} — {formatETB(z.fee)} (≈{z.days} day{z.days > 1 ? "s" : ""})</option>)}
            </select>
            {fe("zoneId") && <span className="text-xs text-red-400">{fe("zoneId")}</span>}</label>
          <label className="block"><span className="mb-1 block text-sm text-muted">Address (sub-city, woreda, street, landmark)</span>
            <textarea className={input} rows={3} value={f.address} onChange={set("address")} />
            {fe("address") && <span className="text-xs text-red-400">{fe("address")}</span>}</label>
          <label className="block"><span className="mb-1 block text-sm text-muted">Order notes (optional)</span>
            <input className={input} value={f.notes} onChange={set("notes")} /></label>
        </section>

        <section className="rounded-xl border border-gold/20 bg-ink-2 p-5">
          <h2 className="text-lg font-semibold">Payment method</h2>
          {available.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Online payment is not available right now. Your order will be saved and you can pay from “My orders” once it is enabled.</p>
          ) : (
            <div className="mt-3 space-y-2 text-sm">
              {available.map((m) => (
                <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${mode === m ? "border-gold" : "border-white/10"}`}>
                  <input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} />
                  {m === "LIVE" ? "Pay with Chapa (Telebirr, CBE Birr, cards and more)" : "Chapa Demo Payment — test mode, no real money"}
                </label>
              ))}
              <p className="text-xs text-muted">After you place the order you will be redirected to Chapa&apos;s secure checkout.</p>
            </div>
          )}
        </section>
      </div>

      <aside className="h-fit space-y-4 rounded-xl border border-gold/30 bg-ink-2 p-5">
        <h2 className="text-lg font-semibold">Your order</h2>
        <ul className="space-y-3 text-sm">
          {cart.lines.map((l) => (
            <li key={l.id} className="flex justify-between gap-3">
              <span>{l.name}{l.size && ` (${l.size})`} <span className="text-muted">× {l.qty}</span></span>
              <span>{formatETB(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatETB(cart.subtotal)}</dd></div>
          {cart.discount > 0 && <div className="flex justify-between text-green-400"><dt>Discount ({cart.couponCode})</dt><dd>− {formatETB(cart.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{cart.deliveryFee === null ? "Choose location" : formatETB(cart.deliveryFee)}</dd></div>
          <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-bold"><dt>Total</dt><dd className="text-gold">{formatETB(cart.total)}</dd></div>
        </dl>
        {err?.message && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{err.message}</p>}
        <button disabled={busy || !zoneId} className="btn-gold w-full rounded-lg py-3 disabled:opacity-50">
          {busy ? "Please wait…" : mode ? "Place order & pay" : "Place order"}
        </button>
      </aside>
    </form>
  );
}
