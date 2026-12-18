"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function WishlistButton({ productId, initial, label = false }: { productId: string; initial: boolean; label?: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    const res = await fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) });
    setBusy(false);
    if (res.status === 401) return router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
    const data = await res.json();
    if (data.ok) { setOn(data.inWishlist); router.refresh(); }
  }

  return (
    <button onClick={toggle} disabled={busy} aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
      className={`rounded-full border border-gold/40 bg-ink/70 px-3 py-1.5 text-sm backdrop-blur transition hover:bg-gold/20 ${on ? "text-gold" : "text-white"}`}>
      {on ? "♥" : "♡"}{label && <span className="ml-2">{on ? "In wishlist" : "Add to wishlist"}</span>}
    </button>
  );
}
