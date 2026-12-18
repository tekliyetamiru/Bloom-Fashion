"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function cancel() {
    if (!confirm("Cancel this order? This cannot be undone.")) return;
    setBusy(true);
    const res = await fetch(`/api/orders/${orderId}/cancel`, { method: "POST" });
    const data = await res.json();
    setBusy(false);
    if (data.ok) router.refresh(); else setMsg(data.message);
  }
  return (
    <div>
      <button onClick={cancel} disabled={busy} className="rounded-lg border border-red-500/60 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50">
        {busy ? "Cancelling…" : "Cancel order"}
      </button>
      {msg && <p className="mt-2 text-sm text-red-400">{msg}</p>}
    </div>
  );
}
