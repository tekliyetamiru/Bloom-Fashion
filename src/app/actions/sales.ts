"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { NOT_ALLOWED, type Result, done, fail, fieldErrors, getAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { changeOrderStatus } from "@/lib/order-flow";
import { normalizeEthiopianPhone } from "@/lib/phone";

// ---------------- orders ----------------
export async function updateOrderStatus(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const parsed = z.object({ orderId: z.string(), status: z.enum(["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]), note: z.string().trim().max(300).optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail("Choose a status.");
  const r = await changeOrderStatus(parsed.data.orderId, parsed.data.status, admin.id, parsed.data.note || undefined);
  if (r.ok) await audit("order.status", { actorId: admin.id, entity: "Order", entityId: parsed.data.orderId, meta: { to: parsed.data.status } });
  return r.ok ? done(r.needsRefund ? `${r.message} This order was PAID - refund the customer, then mark the payment as refunded.` : r.message) : fail(r.message);
}

export async function quickOrderStatus(orderId: string, status: "CONFIRMED" | "CANCELLED"): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const r = await changeOrderStatus(orderId, status, admin.id);
  if (r.ok) await audit("order.status", { actorId: admin.id, entity: "Order", entityId: orderId, meta: { to: status } });
  return r.ok ? done(r.needsRefund ? `${r.message} PAID order: refund required.` : r.message) : fail(r.message);
}

const deliverySchema = z.object({
  orderId: z.string(), status: z.enum(["PENDING", "ASSIGNED", "IN_TRANSIT", "FAILED"]),
  courierName: z.string().trim().max(80).default(""), courierPhone: z.string().trim().max(20).default(""), trackingNote: z.string().trim().max(300).default(""),
});

export async function saveDelivery(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const parsed = deliverySchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail("Check the delivery details.", fieldErrors(parsed.error));
  const d = parsed.data;
  const phone = d.courierPhone ? normalizeEthiopianPhone(d.courierPhone) : "";
  if (d.courierPhone && !phone) return fail("Enter a valid Ethiopian phone number for the courier.");
  const order = await db.order.findUnique({ where: { id: d.orderId }, select: { status: true } });
  if (!order || ["DELIVERED", "CANCELLED"].includes(order.status)) return fail("This order's delivery can no longer be edited.");
  await db.delivery.upsert({
    where: { orderId: d.orderId },
    update: { status: d.status, courierName: d.courierName || null, courierPhone: phone || null, trackingNote: d.trackingNote || null, ...(d.status === "IN_TRANSIT" ? { shippedAt: new Date() } : {}) },
    create: { orderId: d.orderId, status: d.status, courierName: d.courierName || null, courierPhone: phone || null, trackingNote: d.trackingNote || null },
  });
  await audit("delivery.update", { actorId: admin.id, entity: "Order", entityId: d.orderId, meta: { status: d.status } });
  return done("Delivery details saved.");
}

export async function markPaymentRefunded(paymentId: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const p = await db.payment.findUnique({ where: { id: paymentId }, include: { order: true } });
  if (!p || p.status !== "SUCCESS") return fail("Only successful payments can be marked as refunded.");
  if (p.order.status !== "CANCELLED") return fail("Cancel the order first.");
  await db.payment.update({ where: { id: paymentId }, data: { status: "REFUNDED" } });
  await db.notification.create({ data: { userId: p.order.userId, type: "PAYMENT", title: "Refund issued", body: `Your payment for order ${p.order.orderNumber} has been refunded.`, link: `/orders/${p.orderId}` } });
  await audit("payment.refunded", { actorId: admin.id, entity: "Payment", entityId: paymentId });
  return done("Marked as refunded. (Send the money back through your Chapa dashboard first.)");
}

// ---------------- delivery zones ----------------
const zoneSchema = z.object({
  id: z.string().optional(), name: z.string().trim().min(2, "Enter an area name").max(60),
  feeEtb: z.coerce.number().min(0, "Fee can't be negative").max(100000), estimatedDays: z.coerce.number().int().min(1).max(30), isActive: z.boolean(),
});

export async function saveZone(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const parsed = zoneSchema.safeParse({ id: fd.get("id") || undefined, name: fd.get("name"), feeEtb: fd.get("feeEtb"), estimatedDays: fd.get("estimatedDays"), isActive: fd.get("isActive") === "on" });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form.");
  const { id, ...data } = parsed.data;
  try {
    if (id) await db.deliveryZone.update({ where: { id }, data }); else await db.deliveryZone.create({ data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("A delivery area with this name already exists.");
    return fail("Could not save the delivery area.");
  }
  await audit(id ? "zone.update" : "zone.create", { actorId: admin.id, entity: "DeliveryZone", entityId: id, meta: data });
  redirect("/admin/delivery");
}

export async function deleteZone(id: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  if ((await db.order.count({ where: { zoneId: id } })) > 0) {
    await db.deliveryZone.update({ where: { id }, data: { isActive: false } });
    return done("This area has past orders, so it was deactivated instead of deleted.");
  }
  await db.deliveryZone.delete({ where: { id } }).catch(() => null);
  await audit("zone.delete", { actorId: admin.id, entity: "DeliveryZone", entityId: id });
  return done("Delivery area deleted.");
}

// ---------------- coupons ----------------
const optNum = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().positive().optional());
const optInt = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().positive().optional());
const optDate = z.preprocess((v) => (v === "" || v == null ? undefined : new Date(String(v))), z.date().optional());
const couponSchema = z.object({
  id: z.string().optional(),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Code: 3-30 letters, numbers, - or _"),
  description: z.string().trim().max(120).default(""),
  type: z.enum(["PERCENT", "FIXED"]), value: z.coerce.number().positive("Enter a value"),
  minOrderEtb: optNum, maxDiscountEtb: optNum, usageLimit: optInt, startsAt: optDate, expiresAt: optDate, isActive: z.boolean(),
}).refine((d) => d.type !== "PERCENT" || d.value <= 100, { message: "Percent can't exceed 100", path: ["value"] })
  .refine((d) => !d.startsAt || !d.expiresAt || d.expiresAt > d.startsAt, { message: "Expiry must be after the start date", path: ["expiresAt"] });

export async function saveCoupon(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const parsed = couponSchema.safeParse({
    id: fd.get("id") || undefined, code: fd.get("code"), description: fd.get("description") ?? "", type: fd.get("type"), value: fd.get("value"),
    minOrderEtb: fd.get("minOrderEtb"), maxDiscountEtb: fd.get("maxDiscountEtb"), usageLimit: fd.get("usageLimit"),
    startsAt: fd.get("startsAt"), expiresAt: fd.get("expiresAt"), isActive: fd.get("isActive") === "on",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form.", fieldErrors(parsed.error));
  const { id, description, startsAt, expiresAt, minOrderEtb, maxDiscountEtb, usageLimit, ...rest } = parsed.data;
  const data = {
    ...rest, description: description || null,
    minOrderEtb: minOrderEtb ?? null, maxDiscountEtb: maxDiscountEtb ?? null, usageLimit: usageLimit ?? null,
    // Dates are Ethiopian calendar days (UTC+3): a coupon starts at 00:00 and ends at 23:59 local time.
    startsAt: startsAt ? new Date(startsAt.getTime() - 3 * 3600_000) : null,
    expiresAt: expiresAt ? new Date(expiresAt.getTime() + 21 * 3600_000 - 60_000) : null,
  };
  try {
    if (id) await db.coupon.update({ where: { id }, data }); else await db.coupon.create({ data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("This coupon code already exists.");
    return fail("Could not save the coupon.");
  }
  await audit(id ? "coupon.update" : "coupon.create", { actorId: admin.id, entity: "Coupon", entityId: id, meta: { code: data.code } });
  redirect("/admin/coupons");
}

export async function toggleCoupon(id: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const c = await db.coupon.findUnique({ where: { id } });
  if (!c) return fail("Coupon not found.");
  await db.coupon.update({ where: { id }, data: { isActive: !c.isActive } });
  await audit("coupon.toggle", { actorId: admin.id, entity: "Coupon", entityId: id, meta: { isActive: !c.isActive } });
  return done(c.isActive ? "Coupon disabled." : "Coupon enabled.");
}

export async function deleteCoupon(id: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  if ((await db.order.count({ where: { couponId: id } })) > 0) return fail("This coupon was used on orders. Disable it instead of deleting.");
  await db.coupon.delete({ where: { id } }).catch(() => null);
  await audit("coupon.delete", { actorId: admin.id, entity: "Coupon", entityId: id });
  return done("Coupon deleted.");
}

// ---------------- reviews ----------------
export async function setReviewApproved(id: string, approved: boolean): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  await db.review.update({ where: { id }, data: { isApproved: approved } }).catch(() => null);
  await audit("review.moderate", { actorId: admin.id, entity: "Review", entityId: id, meta: { approved } });
  return done(approved ? "Review is visible." : "Review hidden.");
}

export async function deleteReview(id: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  await db.review.delete({ where: { id } }).catch(() => null);
  await audit("review.delete", { actorId: admin.id, entity: "Review", entityId: id });
  return done("Review deleted.");
}
