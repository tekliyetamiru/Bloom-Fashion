"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Result = { ok: boolean; message?: string; redirect?: string; fieldErrors?: Record<string, string[]> };

async function post(url: string, body: unknown): Promise<Result> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return await res.json();
  } catch {
    return { ok: false, message: "Network error. Please try again." };
  }
}

function Shell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-[75vh] items-center justify-center p-4">
      <div className="fade-up w-full max-w-md rounded-2xl border border-gold/30 bg-ink-2 p-6 shadow-gold sm:p-8">
        <h1 className="gold-text text-3xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}

function Field(props: { label: string; name: string; type?: string; value: string; onChange: (v: string) => void; error?: string; placeholder?: string; autoComplete?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{props.label}</span>
      <input
        name={props.name}
        type={props.type ?? "text"}
        value={props.value}
        placeholder={props.placeholder}
        autoComplete={props.autoComplete}
        onChange={(e) => props.onChange(e.target.value)}
        className="w-full rounded-lg border border-white/10 bg-ink px-3 py-2 text-white outline-none focus:border-gold"
      />
      {props.error && <span className="mt-1 block text-xs text-red-400">{props.error}</span>}
    </label>
  );
}

function Banner({ r }: { r: Result | null }) {
  if (!r?.message) return null;
  return <p className={`rounded-lg px-3 py-2 text-sm ${r.ok ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>{r.message}</p>;
}

function useSubmit(url: string, build: () => unknown) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await post(url, build());
    setRes(r);
    setBusy(false);
    if (r.ok && r.redirect) { router.push(r.redirect); router.refresh(); }
  }
  return { busy, res, submit, err: (k: string) => res?.fieldErrors?.[k]?.[0] };
}

const Submit = ({ busy, children }: { busy: boolean; children: React.ReactNode }) => (
  <button disabled={busy} className="btn-gold w-full rounded-lg py-2.5 disabled:opacity-60">{busy ? "Please wait…" : children}</button>
);
const linkCls = "text-gold hover:text-gold-light";

export function LoginForm({ next }: { next?: string }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const { busy, res, submit, err } = useSubmit("/api/auth/login", () => ({ email, password, next }));
  return (
    <Shell title="Welcome back" subtitle="Sign in to your account">
      <form onSubmit={submit} className="space-y-4">
        <Banner r={res} />
        <Field label="Email" name="email" type="email" value={email} onChange={setEmail} error={err("email")} autoComplete="email" />
        <Field label="Password" name="password" type="password" value={password} onChange={setPassword} error={err("password")} autoComplete="current-password" />
        <Submit busy={busy}>Sign in</Submit>
        <div className="flex justify-between text-sm">
          <Link href="/forgot-password" className={linkCls}>Forgot password?</Link>
          <Link href="/register" className={linkCls}>Create account</Link>
        </div>
      </form>
    </Shell>
  );
}

export function RegisterForm() {
  const [f, setF] = useState({ fullName: "", email: "", phone: "", password: "" });
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const { busy, res, submit, err } = useSubmit("/api/auth/register", () => f);
  return (
    <Shell title="Create account" subtitle="Join us to shop and track your orders">
      <form onSubmit={submit} className="space-y-4">
        <Banner r={res} />
        <Field label="Full name" name="fullName" value={f.fullName} onChange={set("fullName")} error={err("fullName")} autoComplete="name" />
        <Field label="Email" name="email" type="email" value={f.email} onChange={set("email")} error={err("email")} autoComplete="email" />
        <Field label="Phone (optional)" name="phone" value={f.phone} onChange={set("phone")} error={err("phone")} placeholder="+251911234567 or 0911234567" autoComplete="tel" />
        <Field label="Password" name="password" type="password" value={f.password} onChange={set("password")} error={err("password")} autoComplete="new-password" />
        <p className="text-xs text-muted">8+ characters with upper-case, lower-case and a number.</p>
        <Submit busy={busy}>Create account</Submit>
        <p className="text-center text-sm text-muted">Already registered? <Link href="/login" className={linkCls}>Sign in</Link></p>
      </form>
    </Shell>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const { busy, res, submit, err } = useSubmit("/api/auth/forgot-password", () => ({ email }));
  return (
    <Shell title="Reset password" subtitle="We'll email you a reset link">
      <form onSubmit={submit} className="space-y-4">
        <Banner r={res} />
        <Field label="Email" name="email" type="email" value={email} onChange={setEmail} error={err("email")} autoComplete="email" />
        <Submit busy={busy}>Send reset link</Submit>
        <p className="text-center text-sm"><Link href="/login" className={linkCls}>Back to sign in</Link></p>
      </form>
    </Shell>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const { busy, res, submit, err } = useSubmit("/api/auth/reset-password", () => ({ token, password }));
  return (
    <Shell title="Choose a new password">
      <form onSubmit={submit} className="space-y-4">
        <Banner r={res} />
        <Field label="New password" name="password" type="password" value={password} onChange={setPassword} error={err("password")} autoComplete="new-password" />
        <Submit busy={busy}>Update password</Submit>
        {res?.ok && <p className="text-center text-sm"><Link href="/login" className={linkCls}>Go to sign in</Link></p>}
      </form>
    </Shell>
  );
}

export function LogoutButton() {
  return (
    <button
      onClick={async () => { await post("/api/auth/logout", {}); window.location.assign("/"); }}
      className="rounded-lg border border-gold/50 px-4 py-2 text-gold hover:bg-gold/10"
    >
      Sign out
    </button>
  );
}
