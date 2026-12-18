import { NextResponse } from "next/server";

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

export function ok(data: Record<string, unknown> = {}, status = 200) {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export function fail(message: string, status = 400, fieldErrors?: Record<string, string[] | undefined>) {
  return NextResponse.json({ ok: false, message, fieldErrors }, { status });
}

export async function readJson(req: Request): Promise<unknown> {
  try { return await req.json(); } catch { return null; }
}

/** CSRF defence for cookie auth: reject cross-origin state-changing requests. */
export function checkOrigin(req: Request): NextResponse | null {
  const origin = req.headers.get("origin");
  if (!origin) return null; // same-origin navigations / non-browser clients
  const host = req.headers.get("host");
  try {
    if (new URL(origin).host !== host) return fail("Cross-origin request blocked.", 403);
  } catch {
    return fail("Bad origin.", 403);
  }
  return null;
}

/** Only allow same-site relative redirects (prevents open redirect). */
export function safeNext(next: unknown, fallback: string): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
