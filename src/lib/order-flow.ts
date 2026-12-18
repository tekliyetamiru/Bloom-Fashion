import type { OrderStatus } from "@prisma/client";
import { db } from "./db";
import { queueEmail } from "./email";
import { sendOrderEmail } from "./order-emails";

export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const TX = { maxWait: 15000, timeout: 45000 };
const MESSAGES: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "has been confirmed", PROCESSING: "is being prepared", SHIPPED: "has been shipped", DELIVERED: "was delivered. Enjoy!", CANCELLED: "was cancelled",
};

export async function changeOrderStatus(orderId: string, to: OrderStatus, actorId: string | null, note?: string): Promise<{ ok: boolean; message: string; needsRefund?: boolean }> {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
  if (!order) return { ok: false, message: "Order not found." };
  if (!NEXT_STATUSES[order.status].includes(to)) return { ok: false, message: `An order that is ${order.status} cannot move to ${to}.` };
  const paid = order.payments.some((p) => p.status === "SUCCESS");
  if (["PROCESSING", "SHIPPED", "DELIVERED"].includes(to) && !paid) return { ok: false, message: "This order has no verified payment yet, so it can't be processed or shipped." };

  try {
    await db.$transaction(async (tx) => {
      const res = await tx.order.updateMany({
        where: { id: orderId, status: order.status }, // guards against two admins racing
        data: { status: to, ...(to === "CANCELLED" ? { cancelledAt: new Date() } : {}), ...(note ? { notes: [order.notes, `[admin] ${note}`].filter(Boolean).join("\n") } : {}) },
      });
      if (res.count !== 1) throw new Error("STATE_CHANGED");

      if (to === "CANCELLED") {
        for (const it of order.items) {
          const p = await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } }, select: { stock: true } });
          await tx.inventoryTransaction.create({ data: { productId: it.productId, type: "ORDER_RELEASED", quantity: it.quantity, stockAfter: p.stock, reason: `Order ${order.orderNumber} cancelled by admin`, orderId, createdById: actorId } });
        }
        await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
        await tx.delivery.updateMany({ where: { orderId }, data: { status: "FAILED" } });
      }
      if (to === "SHIPPED") await tx.delivery.updateMany({ where: { orderId }, data: { status: "IN_TRANSIT", shippedAt: new Date() } });
      if (to === "DELIVERED") {
        await tx.delivery.updateMany({ where: { orderId }, data: { status: "DELIVERED", deliveredAt: new Date() } });
        for (const it of order.items) await tx.product.update({ where: { id: it.productId }, data: { soldCount: { increment: it.quantity } } });
      }
      await tx.notification.create({ data: { userId: order.userId, type: "ORDER", title: `Order ${order.orderNumber}`, body: `Your order ${MESSAGES[to] ?? to.toLowerCase()}.`, link: `/orders/${orderId}` } });
    }, TX);
  } catch (e) {
    if (e instanceof Error && e.message === "STATE_CHANGED") return { ok: false, message: "The order was changed by someone else. Please reload." };
    console.error("changeOrderStatus", e);
    return { ok: false, message: "Could not update the order." };
  }
  if (["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].includes(to)) queueEmail(() => sendOrderEmail(orderId, "status", to));
  return { ok: true, message: `Order is now ${to}.`, needsRefund: to === "CANCELLED" && paid };
}
