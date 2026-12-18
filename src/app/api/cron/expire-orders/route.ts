import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { changeOrderStatus } from "@/lib/order-flow";
import { settlePayment } from "@/lib/payments";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Releases stock held by orders that were never paid. Vercel Cron calls this daily with
 * "Authorization: Bearer $CRON_SECRET". Before cancelling, every pending payment is re-checked
 * with Chapa, so a customer who paid late is never cancelled by mistake.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ ok: false }, { status: 401 });

  const hours = Number(process.env.ORDER_EXPIRY_HOURS ?? 24);
  const cutoff = new Date(Date.now() - hours * 3_600_000);
  const stale = await db.order.findMany({
    where: { status: "PENDING", createdAt: { lt: cutoff }, payments: { none: { status: "SUCCESS" } } },
    take: 50, include: { payments: { where: { status: "PENDING" }, select: { txRef: true } } },
  });

  let cancelled = 0, skipped = 0;
  for (const o of stale) {
    for (const p of o.payments) await settlePayment(p.txRef);
    const paid = await db.payment.count({ where: { orderId: o.id, status: "SUCCESS" } });
    if (paid > 0) { skipped++; continue; }
    const r = await changeOrderStatus(o.id, "CANCELLED", null, `Auto-cancelled: unpaid after ${hours}h`);
    if (r.ok) cancelled++; else skipped++;
  }
  return NextResponse.json({ ok: true, checked: stale.length, cancelled, skipped });
}
