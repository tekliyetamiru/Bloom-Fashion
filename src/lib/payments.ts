import type { PaymentMode, Prisma } from "@prisma/client";
import { audit } from "./audit";
import { ChapaError, ChapaNetworkError, credsFor, initializeTransaction, isConfigured, verifyTransaction } from "./chapa";
import { db } from "./db";
import { queueEmail } from "./email";
import { sendOrderEmail } from "./order-emails";
import { num } from "./pricing";

export type Modes = { DEMO: boolean; LIVE: boolean };

/** A mode is offered only if an admin enabled it AND its keys exist (and are the right kind). */
export async function availableModes(): Promise<Modes> {
  const rows = await db.paymentConfiguration.findMany();
  const on = (m: PaymentMode) => !!rows.find((r) => r.mode === m)?.isEnabled && isConfigured(m);
  return { DEMO: on("DEMO"), LIVE: on("LIVE") };
}

const newTxRef = (orderNumber: string) => `BF-${orderNumber}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const localPhone = (p: string) => (p.startsWith("+251") ? `0${p.slice(4)}` : p);

async function notifyAdmins(title: string, body: string, link = "/admin/payments") {
  const admins = await db.user.findMany({ where: { role: { name: { in: ["ADMIN", "SUPER_ADMIN"] } }, isActive: true }, select: { id: true } });
  if (admins.length) await db.notification.createMany({ data: admins.map((a) => ({ userId: a.id, type: "PAYMENT", title, body, link })) });
}

export async function createPaymentForOrder(userId: string, orderId: string, mode: PaymentMode): Promise<{ ok: true; checkoutUrl: string } | { ok: false; message: string }> {
  const modes = await availableModes();
  if (!modes[mode]) return { ok: false, message: `${mode === "DEMO" ? "Demo" : "Live"} payment is not available right now.` };

  const order = await db.order.findFirst({ where: { id: orderId, userId }, include: { user: true, payments: true } });
  if (!order) return { ok: false, message: "Order not found." };
  if (!["PENDING", "CONFIRMED"].includes(order.status)) return { ok: false, message: "This order can no longer be paid." };
  if (order.payments.some((p) => p.status === "SUCCESS")) return { ok: false, message: "This order is already paid." };

  // Reuse a fresh pending checkout instead of creating duplicates.
  const fresh = order.payments.find((p) => p.mode === mode && p.status === "PENDING" && p.checkoutUrl && Date.now() - p.createdAt.getTime() < 30 * 60 * 1000);
  if (fresh?.checkoutUrl) return { ok: true, checkoutUrl: fresh.checkoutUrl };

  const txRef = newTxRef(order.orderNumber);
  const payment = await db.payment.create({
    data: { orderId: order.id, mode, txRef, amountEtb: order.totalEtb, currency: "ETB", status: "PENDING" },
  });

  const [first, ...rest] = order.shipName.trim().split(/\s+/);
  const base = appUrl();
  try {
    const checkoutUrl = await initializeTransaction(mode, {
      amount: num(order.totalEtb), email: order.user.email, firstName: first || "Customer", lastName: rest.join(" ") || "Customer",
      phone: localPhone(order.shipPhone), txRef,
      returnUrl: `${base}/payment/result/${encodeURIComponent(txRef)}`,
      // Chapa's servers call this: only include when the site is publicly reachable.
      callbackUrl: base.startsWith("https://") ? `${base}/api/payments/callback` : undefined,
      title: "Bloom Fashion", description: `Order ${order.orderNumber}`,
    });
    await db.payment.update({ where: { id: payment.id }, data: { checkoutUrl } });
    return { ok: true, checkoutUrl };
  } catch (e) {
    const message = e instanceof ChapaError || e instanceof ChapaNetworkError ? e.message : "Could not start the payment.";
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED", failureReason: message.slice(0, 300) } });
    console.error("chapa init failed", e);
    return { ok: false, message };
  }
}

export type SettleState = "success" | "failed" | "pending" | "error" | "mismatch" | "unknown";
export interface SettleResult { state: SettleState; message?: string }

/**
 * Idempotent. Called from the return page, Chapa's callback, the webhook and the admin
 * "re-verify" button. It NEVER trusts the caller: it asks Chapa, then checks tx_ref,
 * currency and amount before marking anything paid.
 */
export async function settlePayment(txRef: string): Promise<SettleResult> {
  const payment = await db.payment.findUnique({ where: { txRef }, include: { order: true } });
  if (!payment) return { state: "unknown" };
  if (payment.status === "SUCCESS") return { state: "success" };

  let v;
  try {
    v = await verifyTransaction(payment.mode, txRef);
  } catch (e) {
    console.error("chapa verify error", e);
    return { state: "error", message: "We couldn't confirm your payment yet. Please check again in a moment." };
  }

  if (!v.found || v.status === "pending") return { state: "pending" };

  if (v.status !== "success") {
    await db.payment.updateMany({
      where: { id: payment.id, status: { in: ["PENDING"] } },
      data: { status: "FAILED", rawResponse: (v.raw ?? {}) as Prisma.InputJsonValue, failureReason: `Chapa status: ${v.status}` },
    });
    return { state: "failed", message: "The payment was not completed." };
  }

  // Chapa says success: make sure it is the right money for the right order.
  const amountOk = Math.abs((v.amount ?? NaN) - num(payment.amountEtb)) < 0.01;
  const currencyOk = (v.currency ?? "").toUpperCase() === "ETB";
  const refOk = !v.txRef || v.txRef === txRef;
  if (!amountOk || !currencyOk || !refOk) {
    await db.payment.updateMany({
      where: { id: payment.id, status: { not: "SUCCESS" } },
      data: { status: "FAILED", rawResponse: (v.raw ?? {}) as Prisma.InputJsonValue, failureReason: "VERIFICATION_MISMATCH (amount/currency/reference)" },
    });
    await audit("payment.mismatch", { entity: "Payment", entityId: payment.id, meta: { expected: num(payment.amountEtb), got: v.amount, currency: v.currency } });
    await notifyAdmins("Payment needs review", `Chapa reported success for ${payment.order.orderNumber} but the details did not match. Check ${txRef}.`);
    return { state: "mismatch", message: "We could not match this payment to your order. Our team has been notified." };
  }

  const claimed = await db.$transaction(async (tx) => {
    // Atomic claim: only one caller (return page / webhook / callback) can flip it to SUCCESS.
    const res = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "SUCCESS" } },
      data: { status: "SUCCESS", verifiedAt: new Date(), chapaRef: v.reference ?? null, rawResponse: (v.raw ?? {}) as Prisma.InputJsonValue, failureReason: null },
    });
    if (res.count !== 1) return false;
    await tx.order.updateMany({ where: { id: payment.orderId, status: "PENDING" }, data: { status: "CONFIRMED" } });
    await tx.notification.create({
      data: { userId: payment.order.userId, type: "PAYMENT", title: "Payment received", body: `We received your payment for order ${payment.order.orderNumber}. Thank you!`, link: `/orders/${payment.orderId}` },
    });
    return true;
  }, { maxWait: 15000, timeout: 45000 });

  if (claimed) {
    queueEmail(() => sendOrderEmail(payment.orderId, "paid"));
    const fresh = await db.order.findUnique({ where: { id: payment.orderId }, select: { status: true, orderNumber: true } });
    if (fresh?.status === "CANCELLED") {
      await notifyAdmins("Refund needed", `Order ${fresh.orderNumber} was cancelled but a payment arrived (${txRef}). Please refund the customer.`);
    } else {
      await notifyAdmins("New paid order", `Order ${payment.order.orderNumber} has been paid (${payment.mode === "DEMO" ? "DEMO" : "LIVE"}).`, "/admin/payments");
    }
  }
  return { state: "success" };
}

/** Customer abandons a payment attempt. Re-checks with Chapa first so a real payment is never cancelled. */
export async function cancelPendingPayment(txRef: string, userId: string): Promise<SettleResult> {
  const payment = await db.payment.findFirst({ where: { txRef, order: { userId } } });
  if (!payment) return { state: "unknown" };
  const r = await settlePayment(txRef);
  if (r.state !== "pending") return r;
  await db.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "CANCELLED", failureReason: "Cancelled by customer" } });
  return { state: "pending", message: "cancelled" };
}
