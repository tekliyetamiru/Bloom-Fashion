/* eslint-disable @typescript-eslint/no-explicit-any */
import type { PaymentMode } from "@prisma/client";
import { getChapaCreds } from "./chapa-config";

// Same host for test and live: the KEY decides the environment (CHASECK_TEST-... = sandbox).
const BASE = process.env.CHAPA_BASE_URL ?? "https://api.chapa.co/v1";

export class ChapaError extends Error {}
export class ChapaNetworkError extends Error {}

/** Guard rails so a live key can never be used in demo mode, or the reverse. */
export function credsFor(mode: PaymentMode) {
  const c = getChapaCreds(mode);
  const isTest = c.secretKey.includes("TEST");
  if (mode === "DEMO" && !isTest) throw new ChapaError("Demo mode requires a Chapa TEST secret key.");
  if (mode === "LIVE" && isTest) throw new ChapaError("Live mode requires a Chapa LIVE secret key.");
  return c;
}

export function isConfigured(mode: PaymentMode): boolean {
  try { credsFor(mode); return true; } catch { return false; }
}

async function call(mode: PaymentMode, path: string, init?: { method?: string; body?: unknown }) {
  const { secretKey } = credsFor(mode);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25_000);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: init?.method ?? "GET",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
      body: init?.body ? JSON.stringify(init.body) : undefined,
      signal: ctl.signal,
      cache: "no-store",
    });
    let json: any = null;
    try { json = await res.json(); } catch { /* non-JSON body */ }
    return { httpStatus: res.status, json };
  } catch {
    throw new ChapaNetworkError("Could not reach Chapa. Please try again in a moment.");
  } finally {
    clearTimeout(timer);
  }
}

const msg = (j: any) => (j?.message == null ? "Unknown error" : typeof j.message === "string" ? j.message : JSON.stringify(j.message));

export interface InitParams {
  amount: number; email: string; firstName: string; lastName: string; phone?: string;
  txRef: string; returnUrl: string; callbackUrl?: string; title: string; description: string;
}

export async function initializeTransaction(mode: PaymentMode, p: InitParams): Promise<string> {
  const { httpStatus, json } = await call(mode, "/transaction/initialize", {
    method: "POST",
    body: {
      amount: p.amount.toFixed(2), currency: "ETB", email: p.email,
      first_name: p.firstName, last_name: p.lastName, ...(p.phone ? { phone_number: p.phone } : {}),
      tx_ref: p.txRef, return_url: p.returnUrl, ...(p.callbackUrl ? { callback_url: p.callbackUrl } : {}),
      customization: { title: p.title.slice(0, 16), description: p.description },
    },
  });
  const url = json?.data?.checkout_url;
  if (httpStatus >= 200 && httpStatus < 300 && json?.status === "success" && typeof url === "string") return url;
  throw new ChapaError(`Chapa could not start the payment: ${msg(json)}`);
}

export interface VerifyResult {
  found: boolean;
  status?: string; // success | failed | pending ...
  amount?: number; currency?: string; txRef?: string; reference?: string | null;
  raw?: Record<string, unknown>; message?: string;
}

/** The ONLY source of truth for whether money was received. */
export async function verifyTransaction(mode: PaymentMode, txRef: string): Promise<VerifyResult> {
  const { httpStatus, json } = await call(mode, `/transaction/verify/${encodeURIComponent(txRef)}`);
  if (httpStatus >= 500) throw new ChapaNetworkError("Chapa is temporarily unavailable.");
  const d = json?.data;
  if (httpStatus >= 200 && httpStatus < 300 && json?.status === "success" && d) {
    return {
      found: true, status: String(d.status ?? "").toLowerCase(), amount: Number(d.amount), currency: d.currency,
      txRef: d.tx_ref, reference: d.reference ?? d.ref_id ?? null, raw: d,
    };
  }
  return { found: false, message: msg(json) }; // e.g. customer never completed checkout
}
