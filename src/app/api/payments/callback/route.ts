import { NextResponse } from "next/server";
import { clientIp } from "@/lib/http";
import { settlePayment } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  if (!(await rateLimit(`pay-callback:${clientIp(req)}`, 60, 60 * 1000))) return NextResponse.json({ ok: false }, { status: 429 });
  const sp = new URL(req.url).searchParams;
  const txRef = sp.get("trx_ref") ?? sp.get("tx_ref");
  // Query params (including "status") are ignored on purpose - only Chapa's verify API decides.
  if (txRef && txRef.length < 80) await settlePayment(txRef);
  return NextResponse.json({ ok: true });
}
