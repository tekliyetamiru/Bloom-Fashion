"use client";

import { useState } from "react";

type Modes = { DEMO: boolean; LIVE: boolean };

export function PayButton({ orderId, modes }: { orderId: string; modes: Modes }) {
  const available = (["LIVE", "DEMO"] as const).filter((m) => modes[m]);
  const [mode, setMode] = useState<"LIVE" | "DEMO">(available[0] ?? "DEMO");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (available.length === 0) return <p className="mt-3 text-sm text-muted">Online payment is currently unavailable. Please contact support to complete your order.</p>;

  async function pay() {
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/payments/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, mode }) });
      const data = await res.json();
      if (data.ok && data.checkoutUrl) { window.location.href = data.checkoutUrl; return; }
      setErr(data.message ?? "Could not start the payment.");
    } catch { setErr("Network error. Please try again."); }
    setBusy(false);
  }

  return (
    <div className="mt-4 space-y-3">
      {available.length > 1 && (
        <div className="space-y-2 text-sm">
          {available.map((m) => (
            <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${mode === m ? "border-gold" : "border-white/10"}`}>
              <input type="radio" checked={mode === m} onChange={() => setMode(m)} />
              {m === "LIVE" ? "Pay with Chapa" : "Chapa Demo Payment (test — no real money)"}
            </label>
          ))}
        </div>
      )}
      {available.length === 1 && mode === "DEMO" && <p className="rounded-lg bg-yellow-500/10 px-3 py-2 text-xs text-yellow-400">DEMO MODE — this is a test payment, no real money is charged.</p>}
      <button onClick={pay} disabled={busy} className="btn-gold w-full rounded-lg py-3 disabled:opacity-60">{busy ? "Opening Chapa…" : mode === "DEMO" ? "Pay with Chapa (Demo)" : "Pay with Chapa"}</button>
      {err && <p className="text-sm text-red-400">{err}</p>}
    </div>
  );
}
