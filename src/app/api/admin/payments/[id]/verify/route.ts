import { audit } from "@/lib/audit";
import { adminOrNull } from "@/lib/auth-api";
import { db } from "@/lib/db";
import { checkOrigin, clientIp, fail, ok } from "@/lib/http";
import { settlePayment } from "@/lib/payments";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const admin = await adminOrNull();
  if (!admin) return fail("Not authorized.", 403);
  const { id } = await params;
  const p = await db.payment.findUnique({ where: { id }, select: { txRef: true } });
  if (!p) return fail("Payment not found.", 404);
  const r = await settlePayment(p.txRef);
  await audit("payment.admin_verify", { actorId: admin.id, entity: "Payment", entityId: id, ip: clientIp(req), meta: { result: r.state } });
  return ok({ state: r.state, message: r.message });
}
