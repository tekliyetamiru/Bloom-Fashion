"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AddToCart({ productId, sizes, stock }: { productId: string; sizes: string[]; stock: number }) {
  const router = useRouter();
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const out = stock <= 0;

  async function add() {
    if (sizes.length && !size) return setMsg({ ok: false, text: "Please choose a size." });
    setBusy(true); setMsg(null);
    const res = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "add", productId, size: size || undefined, quantity: qty }) });
    setBusy(false);
    if (res.status === 401) return router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
    const data = await res.json();
    setMsg({ ok: !!data.ok, text: data.ok ? "Added to your cart." : data.message });
    if (data.ok) router.refresh();
  }

  return (
    <div className="space-y-4">
      {sizes.length > 0 && (
        <div>
          <p className="mb-2 text-sm text-muted">Size</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button key={s} onClick={() => setSize(s)} className={`min-h-11 min-w-12 rounded-lg border px-3.5 py-2.5 text-sm ${size === s ? "border-gold bg-gold text-ink" : "border-white/20 hover:border-gold"}`}>{s}</button>
            ))}
          </div>
        </div>
      )}
      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-lg border border-white/20">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-4 py-3" aria-label="Decrease">−</button>
          <span className="w-8 text-center">{qty}</span>
          <button onClick={() => setQty((q) => Math.min(Math.min(10, stock), q + 1))} className="px-4 py-3" aria-label="Increase">+</button>
        </div>
        <button onClick={add} disabled={busy || out} className="btn-gold flex-1 rounded-lg py-3 disabled:opacity-50">
          {out ? "Out of stock" : busy ? "Adding…" : "Add to cart"}
        </button>
      </div>
      {msg && (
        <p className={`text-sm ${msg.ok ? "text-green-400" : "text-red-400"}`}>
          {msg.text} {msg.ok && <Link href="/cart" className="text-gold underline">View cart</Link>}
        </p>
      )}
    </div>
  );
}
