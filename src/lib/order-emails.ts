import { db } from "./db";
import { formatETB } from "./currency";
import { emailHtml, escapeHtml as e, sendEmail } from "./email";

type Kind = "placed" | "paid" | "status";
const STATUS_TEXT: Record<string, string> = { CONFIRMED: "has been confirmed", SHIPPED: "is on its way", DELIVERED: "has been delivered. Enjoy!", CANCELLED: "has been cancelled" };

export async function sendOrderEmail(orderId: string, kind: Kind, status?: string) {
  const o = await db.order.findUnique({ where: { id: orderId }, include: { items: true, user: { select: { email: true } } } });
  if (!o) return;
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const link = `${base}/orders/${o.id}`;
  const lines = o.items.map((i) => `${i.nameSnapshot}${i.size ? ` (${i.size})` : ""} x ${i.quantity} — ${formatETB(Number(i.unitPriceEtb) * i.quantity)}`);
  const table = `<table style="width:100%;font-size:14px;border-collapse:collapse">${o.items.map((i) => `<tr><td style="padding:6px 0;border-bottom:1px solid #333">${e(i.nameSnapshot)}${i.size ? ` (${e(i.size)})` : ""} × ${i.quantity}</td><td style="text-align:right;border-bottom:1px solid #333">${e(formatETB(Number(i.unitPriceEtb) * i.quantity))}</td></tr>`).join("")}
    <tr><td style="padding-top:10px"><b>Total</b></td><td style="text-align:right;color:#d4af37"><b>${e(formatETB(o.totalEtb))}</b></td></tr></table>`;
  const button = `<p><a href="${e(link)}" style="display:inline-block;background:#d4af37;color:#0b0b0b;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">View order</a></p>`;

  let subject: string, title: string, intro: string;
  if (kind === "placed") { subject = `We received your order ${o.orderNumber}`; title = "Thank you for your order!"; intro = `Hi ${o.shipName}, we received order ${o.orderNumber}.`; }
  else if (kind === "paid") { subject = `Payment received for ${o.orderNumber}`; title = "Payment received"; intro = `Hi ${o.shipName}, we received your payment for order ${o.orderNumber}. We'll prepare it for delivery.`; }
  else { if (!status || !STATUS_TEXT[status]) return; subject = `Order ${o.orderNumber} update`; title = "Order update"; intro = `Hi ${o.shipName}, your order ${o.orderNumber} ${STATUS_TEXT[status]}.`; }

  await sendEmail(o.user.email, subject, `${intro}\n\n${lines.join("\n")}\nTotal: ${formatETB(o.totalEtb)}\n\nView your order: ${link}`, emailHtml(title, `<p>${e(intro)}</p>${table}${button}`));

  if (kind === "paid") {
    const admin = (await db.siteSetting.findUnique({ where: { key: "adminNotifyEmail" } }))?.value;
    if (admin) await sendEmail(admin, `New paid order ${o.orderNumber}`, `Order ${o.orderNumber} (${formatETB(o.totalEtb)}) from ${o.shipName} has been paid.\n${base}/admin/orders/${o.id}`);
  }
}
