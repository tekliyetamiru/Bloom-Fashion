"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatETB } from "@/lib/currency";
import type { PricedCart } from "@/lib/pricing";

type Zone = { id: string; name: string; fee: number; days: number };

export function CartView({ initial, zones }: { initial: PricedCart; zones: Zone[] }) {
  const router = useRouter();
  const [cart, setCart] = useState(initial);
  const [zone, setZone] = useState(initial.zone?.id ?? "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function run(url: string, init?: RequestInit) {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(url, init);
      const data = await res.json();
      if (data.cart) setCart(data.cart);
      if (!data.ok) setMsg(data.message ?? "Something went wrong.");
      else router.refresh();
      return data.ok as boolean;
    } catch { setMsg("Network error. Please try again."); return false; }
    finally { setBusy(false); }
  }
  const post = (url: string, body: object) => run(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, zone: zone || undefined }) });

  if (cart.lines.length === 0) {
    return (
      <div className="rounded-xl border border-gold/20 bg-ink-2 p-12 text-center">
        <p className="text-5xl">🛍️</p>
        <h2 className="mt-4 text-xl font-semibold">Your cart is empty</h2>
        <p className="mt-1 text-muted">Find something you love in our collection.</p>
        <Link href="/products" className="btn-gold mt-6 inline-block rounded-lg px-6 py-2.5">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-3">
        {cart.lines.map((l) => (
          <div key={l.id} className="flex gap-4 rounded-xl border border-gold/20 bg-ink-2 p-3">
            <Link href={`/products/${l.slug}`} className="h-28 w-[88px] shrink-0 overflow-hidden rounded-lg bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.image && <img src={l.image} alt={l.name} className="h-28 w-[88px] object-cover" />}
            </Link>
            <div className="flex flex-1 flex-col justify-between">
              <div>
                <Link href={`/products/${l.slug}`} className="font-medium hover:text-gold">{l.name}</Link>
                {l.size && <p className="text-sm text-muted">Size: {l.size}</p>}
                <p className="text-sm text-gold">{formatETB(l.unit)}</p>
                {l.problem && <p className="text-sm text-red-400">{l.problem}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center rounded-lg border border-white/20">
                  <button disabled={busy} onClick={() => post("/api/cart", { action: "set", itemId: l.id, quantity: l.qty - 1 })} className="px-4 py-2" aria-label="Decrease">−</button>
                  <span className="w-8 text-center">{l.qty}</span>
                  <button disabled={busy} onClick={() => post("/api/cart", { action: "set", itemId: l.id, quantity: l.qty + 1 })} className="px-4 py-2" aria-label="Increase">+</button>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-semibold">{formatETB(l.lineTotal)}</span>
                  <button disabled={busy} onClick={() => post("/api/cart", { action: "remove", itemId: l.id })} className="text-sm text-red-400 hover:underline">Remove</button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <aside className="h-fit space-y-4 rounded-xl border border-gold/30 bg-ink-2 p-5">
        <h2 className="text-lg font-semibold">Order summary</h2>

        <div>
          <label className="mb-1 block text-sm text-muted">Delivery location</label>
          <select value={zone} onChange={(e) => { setZone(e.target.value); run(`/api/cart?zone=${e.target.value}`); }}
            className="w-full rounded-lg border border-white/10 bg-ink px-3 py-2 text-sm">
            <option value="">Select to see delivery fee</option>
            {zones.map((z) => <option key={z.id} value={z.id}>{z.name} — {formatETB(z.fee)}</option>)}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm text-muted">Discount code</label>
          {cart.couponCode && !cart.couponError ? (
            <div className="flex items-center justify-between rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-400">
              <span>{cart.couponCode} applied</span>
              <button disabled={busy} onClick={() => run(`/api/cart/coupon?zone=${zone}`, { method: "DELETE" })} className="underline">Remove</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. WELCOME10" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-ink px-3 py-2 text-sm uppercase" />
              <button disabled={busy || !code.trim()} onClick={async () => { if (await post("/api/cart/coupon", { code })) setCode(""); }} className="rounded-lg border border-gold px-4 text-sm text-gold hover:bg-gold/10 disabled:opacity-50">Apply</button>
            </div>
          )}
          {cart.couponError && <p className="mt-1 text-xs text-red-400">{cart.couponError}</p>}
        </div>

        <dl className="space-y-2 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal ({cart.count} items)</dt><dd>{formatETB(cart.subtotal)}</dd></div>
          {cart.discount > 0 && <div className="flex justify-between text-green-400"><dt>Discount</dt><dd>− {formatETB(cart.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{cart.deliveryFee === null ? "Choose location" : formatETB(cart.deliveryFee)}</dd></div>
          <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-bold"><dt>Total</dt><dd className="text-gold">{formatETB(cart.total)}</dd></div>
        </dl>

        {msg && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{msg}</p>}
        {cart.issues.length > 0 && <p className="text-sm text-red-400">Please fix the highlighted items before checking out.</p>}
        {cart.issues.length > 0 ? (
          <button disabled className="btn-gold w-full rounded-lg py-3 opacity-50">Proceed to checkout</button>
        ) : (
          <Link href={`/checkout${zone ? `?zone=${zone}` : ""}`} className="btn-gold block w-full rounded-lg py-3 text-center">Proceed to checkout</Link>
        )}
      </aside>
    </div>
  );
}
