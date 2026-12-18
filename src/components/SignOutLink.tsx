"use client";
import { useState } from "react";

/** Menu item that signs out, then does a full page load so no stale signed-in page stays cached. */
export function SignOutLink() {
  const [busy, setBusy] = useState(false);
  async function out() {
    setBusy(true);
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch { /* reload anyway */ }
    window.location.assign("/");
  }
  return (
    <button onClick={out} disabled={busy} className="block w-full rounded px-2 py-1 text-left text-red-400 hover:bg-red-500/10 disabled:opacity-60">
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
