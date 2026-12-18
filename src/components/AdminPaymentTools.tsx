"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function VerifyButton({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<string | null>(null);
  async function run() {
    setBusy(true);
    const r = await fetch(`/api/admin/payments/${paymentId}/verify`, { method: "POST" });
    const d = await r.json();
    setBusy(false);
    setRes(d.ok ? d.state : d.message);
    if (d.ok) router.refresh();
  }
  return (
    <span className="whitespace-nowrap">
      <button onClick={run} disabled={busy} className="rounded border border-gold/50 px-2 py-1 text-xs text-gold hover:bg-gold/10 disabled:opacity-50">{busy ? "…" : "Re-verify"}</button>
      {res && <span className="ml-2 text-xs text-muted">{res}</span>}
    </span>
  );
}

export function ModeToggle({ mode, enabled, configured }: { mode: "DEMO" | "LIVE"; enabled: boolean; configured: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function toggle() {
    if (mode === "LIVE" && !enabled && !confirm("Enable LIVE payments? Real customer money will be charged.")) return;
    setBusy(true); setErr(null);
    const r = await fetch("/api/admin/payment-config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, isEnabled: !enabled }) });
    const d = await r.json();
    setBusy(false);
    if (d.ok) router.refresh(); else setErr(d.message);
  }
  return (
    <div className="rounded-xl border border-gold/20 bg-ink-2 p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold">{mode === "DEMO" ? "Chapa Demo (sandbox)" : "Chapa Live"}</p>
          <p className={`text-xs ${configured ? "text-green-400" : "text-red-400"}`}>{configured ? "Keys configured on server" : "Keys missing or wrong type in .env"}</p>
        </div>
        <button onClick={toggle} disabled={busy} className={`rounded-lg px-4 py-1.5 text-sm font-semibold disabled:opacity-50 ${enabled ? "bg-green-500/20 text-green-400" : "bg-white/10 text-muted"}`}>
          {busy ? "…" : enabled ? "Enabled" : "Disabled"}
        </button>
      </div>
      {err && <p className="mt-2 text-xs text-red-400">{err}</p>}
    </div>
  );
}
