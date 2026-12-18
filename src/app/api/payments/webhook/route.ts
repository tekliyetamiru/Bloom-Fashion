import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getChapaCreds } from "@/lib/chapa-config";
import { settlePayment } from "@/lib/payments";
import type { Prisma } from "@prisma/client";

const hmac = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("hex");
const safeEq = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function POST(req: Request) {
  const raw = await req.text(); // raw bytes are needed for the signature
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  const txRef = typeof body.tx_ref === "string" ? body.tx_ref : typeof body.trx_ref === "string" ? body.trx_ref : null;
  if (!txRef) return NextResponse.json({ ok: true }); // nothing we can act on; 200 stops retries

  const payment = await db.payment.findUnique({ where: { txRef }, select: { id: true, mode: true } });
  if (!payment) return NextResponse.json({ ok: true });

  // Webhook secret from the Chapa dashboard; Chapa falls back to the API secret key if none was set.
  const prefix = payment.mode === "DEMO" ? "CHAPA_DEMO" : "CHAPA_LIVE";
  let secret = process.env[`${prefix}_WEBHOOK_SECRET`] || "";
  if (!secret) { try { secret = getChapaCreds(payment.mode).secretKey; } catch { /* not configured */ } }
  if (!secret) return NextResponse.json({ ok: false }, { status: 401 });

  const sig = (req.headers.get("x-chapa-signature") ?? req.headers.get("chapa-signature") ?? "").toLowerCase();
  const valid = !!sig && (safeEq(sig, hmac(secret, raw)) || safeEq(sig, hmac(secret, JSON.stringify(body))) || safeEq(sig, hmac(secret, secret)));
  if (!valid) return NextResponse.json({ ok: false, message: "bad signature" }, { status: 401 });

  // Idempotency: each (reference, event, status) is processed once, even if Chapa retries.
  const eventKey = `${txRef}:${String(body.event ?? "event")}:${String(body.status ?? "")}`;
  try {
    await db.webhookEvent.create({ data: { paymentId: payment.id, eventKey, payload: body as Prisma.InputJsonValue } });
  } catch {
    const prior = await db.webhookEvent.findUnique({ where: { eventKey } });
    if (prior?.processed) return NextResponse.json({ ok: true, duplicate: true });
  }

  // Even with a valid signature we still ask Chapa; the body is never trusted for money decisions.
  await settlePayment(txRef);
  await db.webhookEvent.updateMany({ where: { eventKey }, data: { processed: true } });
  return NextResponse.json({ ok: true });
}
