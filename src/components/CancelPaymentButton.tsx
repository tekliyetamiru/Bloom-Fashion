"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CancelPaymentButton({ txRef }: { txRef: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function cancel() {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/payments/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ txRef }) });
    const data = await res.json();
    setBusy(false);
    if (data.ok) router.refresh(); else setMsg(data.message);
  }
  return (
    <span>
      <button onClick={cancel} disabled={busy} className="text-sm text-red-400 underline disabled:opacity-50">{busy ? "Checking…" : "Cancel this payment attempt"}</button>
      {msg && <span className="ml-2 text-sm text-green-400">{msg}</span>}
    </span>
  );
}
