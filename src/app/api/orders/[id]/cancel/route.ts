import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { checkOrigin, clientIp, fail, ok } from "@/lib/http";
import { getSessionUser } from "@/lib/session";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);
  const { id } = await params;

  // Customers can only touch their own orders.
  const order = await db.order.findFirst({ where: { id, userId: user.id }, include: { items: true, payments: true } });
  if (!order) return fail("Order not found.", 404);
  if (!["PENDING", "CONFIRMED"].includes(order.status)) return fail("This order can no longer be cancelled.", 409);
  if (order.payments.some((p) => p.status === "SUCCESS")) return fail("This order has been paid. Please contact support to cancel and arrange a refund.", 409);

  try {
    await db.$transaction(async (tx) => {
      const res = await tx.order.updateMany({ where: { id, status: { in: ["PENDING", "CONFIRMED"] } }, data: { status: "CANCELLED", cancelledAt: new Date() } });
      if (res.count !== 1) throw new Error("STATE");
      for (const it of order.items) {
        const p = await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } }, select: { stock: true } });
        await tx.inventoryTransaction.create({
          data: { productId: it.productId, type: "ORDER_RELEASED", quantity: it.quantity, stockAfter: p.stock, reason: `Order ${order.orderNumber} cancelled`, orderId: order.id, createdById: user.id },
        });
      }
      await tx.payment.updateMany({ where: { orderId: id, status: "PENDING" }, data: { status: "CANCELLED" } });
      await tx.delivery.updateMany({ where: { orderId: id }, data: { status: "FAILED" } });
    }, { maxWait: 15000, timeout: 45000 });
  } catch {
    return fail("Could not cancel this order. Please try again.", 409);
  }
  await audit("order.cancel_by_customer", { actorId: user.id, entity: "Order", entityId: id, ip: clientIp(req) });
  return ok({ message: "Order cancelled." });
}
