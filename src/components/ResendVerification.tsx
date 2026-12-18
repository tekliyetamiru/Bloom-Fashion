"use client";
import { useState } from "react";

export function ResendVerification() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function send() {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/auth/resend-verification", { method: "POST" });
      const d = await res.json();
      setMsg({ ok: !!d.ok, text: d.message ?? "Done." });
    } catch { setMsg({ ok: false, text: "Network error. Please try again." }); }
    setBusy(false);
  }
  return (
    <div className="mt-4 rounded-lg border border-yellow-500/40 bg-yellow-500/10 p-4 text-sm">
      <p className="text-yellow-400">Your email address isn&apos;t verified yet.</p>
      <button onClick={send} disabled={busy} className="mt-2 rounded border border-gold px-3 py-1.5 text-gold hover:bg-gold/10 disabled:opacity-60">{busy ? "Sending…" : "Send verification email"}</button>
      {msg && <p className={`mt-2 ${msg.ok ? "text-green-400" : "text-red-400"}`}>{msg.text}</p>}
    </div>
  );
}
