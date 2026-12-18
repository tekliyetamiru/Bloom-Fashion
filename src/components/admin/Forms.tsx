"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import type { Result } from "@/lib/admin";

type FormAction = (prev: Result | null, fd: FormData) => Promise<Result>;

export const inputCls = "w-full rounded-lg border border-white/10 bg-ink px-3 py-2 text-sm outline-none focus:border-gold";

export function Msg({ r }: { r: Result | null }) {
  if (!r?.message) return null;
  return <span className={`text-sm ${r.ok ? "text-green-400" : "text-red-400"}`}>{r.message}</span>;
}

export function ActionForm({ action, children, submit = "Save", className = "space-y-4", inline = false }: {
  action: FormAction; children: React.ReactNode; submit?: string; className?: string; inline?: boolean;
}) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className={className}>
      {children}
      <div className={`flex flex-wrap items-center gap-3 ${inline ? "" : "pt-1"}`}>
        <button disabled={pending} className="btn-gold rounded-lg px-5 py-2 text-sm disabled:opacity-60">{pending ? "Saving…" : submit}</button>
        <Msg r={state} />
      </div>
    </form>
  );
}

export function ActionButton({ action, label, confirmText, tone = "gold" }: { action: () => Promise<Result>; label: string; confirmText?: string; tone?: "gold" | "red" | "green" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [res, setRes] = useState<Result | null>(null);
  const color = tone === "red" ? "border-red-500/60 text-red-400 hover:bg-red-500/10" : tone === "green" ? "border-green-500/60 text-green-400 hover:bg-green-500/10" : "border-gold/50 text-gold hover:bg-gold/10";
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        disabled={pending}
        onClick={() => {
          if (confirmText && !confirm(confirmText)) return;
          start(async () => { const r = await action(); setRes(r); router.refresh(); });
        }}
        className={`rounded border px-2.5 py-1 text-xs disabled:opacity-50 ${color}`}
      >{pending ? "…" : label}</button>
      <Msg r={res} />
    </span>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
