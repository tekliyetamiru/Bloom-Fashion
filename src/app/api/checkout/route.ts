import { z } from "zod";
import { db } from "@/lib/db";
import { queueEmail } from "@/lib/email";
import { sendOrderEmail } from "@/lib/order-emails";
import { checkOrigin, fail, ok, readJson } from "@/lib/http";
import { evalCoupon, priceCart } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/session";
import { ethiopianPhone } from "@/lib/phone";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  phone: ethiopianPhone,
  zoneId: z.string().min(1, "Choose a delivery location"),
  address: z.string().trim().min(5, "Enter your delivery address").max(300),
  notes: z.string().trim().max(500).optional(),
});

class StockError extends Error {}

const orderNumber = () => {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `ORD-${d}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
};

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to check out.", 401);
  if (!(await rateLimit(`checkout:${user.id}`, 10, 10 * 60 * 1000))) return fail("Too many attempts. Please wait a few minutes.", 429);

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Please fix the highlighted fields.", 400, parsed.error.flatten().fieldErrors);
  const d = parsed.data;

  // Prices, coupon and delivery fee are recomputed on the server; nothing is trusted from the browser.
  const cart = await priceCart(user.id, d.zoneId);
  if (!cart.zone) return fail("Choose a valid delivery location.", 400, { zoneId: ["Choose a valid delivery location"] });
  if (cart.lines.length === 0) return fail("Your cart is empty.", 400);
  if (cart.issues.length) return fail(`Please update your cart: ${cart.issues[0]}`, 409);

  const coupon = cart.couponCode ? await db.coupon.findUnique({ where: { code: cart.couponCode } }) : null;
  const ev = evalCoupon(coupon, cart.subtotal);
  if (cart.couponCode && ev.error) return fail(ev.error, 400);

  try {
    const order = await db.$transaction(
      async (tx) => {
        const lowStock: { name: string; stock: number }[] = [];
        for (const l of cart.lines) {
          // Guarded decrement: succeeds only if enough stock remains (prevents overselling).
          const res = await tx.product.updateMany({ where: { id: l.productId, isActive: true, stock: { gte: l.qty } }, data: { stock: { decrement: l.qty } } });
          if (res.count !== 1) throw new StockError(l.name);
          const p = await tx.product.findUniqueOrThrow({ where: { id: l.productId }, select: { stock: true, lowStockLevel: true } });
          await tx.inventoryTransaction.create({
            data: { productId: l.productId, type: "ORDER_RESERVED", quantity: -l.qty, stockAfter: p.stock, reason: "Order placed", createdById: user.id },
          });
          if (p.stock <= p.lowStockLevel) lowStock.push({ name: l.name, stock: p.stock });
        }

        if (coupon) {
          const r = await tx.coupon.updateMany({
            where: { id: coupon.id, ...(coupon.usageLimit != null ? { usedCount: { lt: coupon.usageLimit } } : {}) },
            data: { usedCount: { increment: 1 } },
          });
          if (r.count !== 1) throw new Error("COUPON_EXHAUSTED");
        }

        const created = await tx.order.create({
          data: {
            orderNumber: orderNumber(), userId: user.id, shipName: d.fullName, shipPhone: d.phone,
            shipCity: cart.zone!.name, shipAddress: d.address, zoneId: cart.zone!.id,
            subtotalEtb: cart.subtotal, discountEtb: ev.discount, deliveryFeeEtb: cart.zone!.fee, totalEtb: cart.total,
            couponId: coupon?.id, notes: d.notes,
            items: { create: cart.lines.map((l) => ({ productId: l.productId, nameSnapshot: l.name, size: l.size, unitPriceEtb: l.unit, quantity: l.qty })) },
            delivery: { create: {} },
          },
        });

        await tx.cartItem.deleteMany({ where: { cartId: cart.cartId } });
        await tx.cart.update({ where: { id: cart.cartId }, data: { couponId: null } });

        if ((await tx.address.count({ where: { userId: user.id } })) === 0) {
          await tx.address.create({ data: { userId: user.id, label: "Home", fullName: d.fullName, phone: d.phone, city: cart.zone!.name, street: d.address, isDefault: true } });
        }

        await tx.notification.create({
          data: { userId: user.id, type: "ORDER", title: "Order placed", body: `Your order ${created.orderNumber} was received.`, link: `/orders/${created.id}` },
        });
        if (lowStock.length) {
          const admins = await tx.user.findMany({ where: { role: { name: { in: ["ADMIN", "SUPER_ADMIN"] } }, isActive: true }, select: { id: true } });
          await tx.notification.createMany({
            data: admins.flatMap((a) => lowStock.map((p) => ({ userId: a.id, type: "STOCK", title: "Low stock", body: `${p.name} has only ${p.stock} left.`, link: "/admin" }))),
          });
        }
        return created;
      },
      { maxWait: 15000, timeout: 45000 }, // generous: the database is far from Ethiopia
    );
    queueEmail(() => sendOrderEmail(order.id, "placed"));
    return ok({ orderId: order.id, redirect: `/orders/${order.id}?placed=1` }, 201);
  } catch (e) {
    if (e instanceof StockError) return fail(`Sorry, "${e.message}" just sold out or has less stock than you requested. Please review your cart.`, 409);
    if (e instanceof Error && e.message === "COUPON_EXHAUSTED") return fail("This coupon has just been fully used. Remove it and try again.", 409);
    console.error("checkout failed", e);
    return fail("Could not place your order. Please try again.", 500);
  }
}
