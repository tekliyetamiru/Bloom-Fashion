import { after } from "next/server";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
export { esc as escapeHtml };

/** Black & gold HTML wrapper. `bodyHtml` must already be escaped by the caller. */
export function emailHtml(title: string, bodyHtml: string) {
  return `<div style="background:#0b0b0b;padding:24px;font-family:Arial,sans-serif;color:#fff">
  <div style="max-width:560px;margin:auto;background:#171717;border:1px solid #d4af37;border-radius:12px;padding:24px">
    <h2 style="color:#d4af37;margin:0 0 16px">${esc(title)}</h2>${bodyHtml}
    <p style="color:#888;font-size:12px;margin-top:24px">This is an automated message. Replies are not monitored.</p>
  </div></div>`;
}

const smtpReady = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

/** Never throws: a mail problem must not break checkout, payment or login flows. */
export async function sendEmail(to: string, subject: string, text: string, html?: string): Promise<boolean> {
  if (!smtpReady()) {
    if (process.env.NODE_ENV !== "production") console.log(`\n=== EMAIL to ${to} ===\nSubject: ${subject}\n${text}\n=====================\n`);
    else console.warn(`Email not sent (SMTP not configured): ${subject} -> ${to}`);
    return false;
  }
  try {
    const nodemailer = await import("nodemailer");
    const port = Number(process.env.SMTP_PORT ?? 587);
    const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    await transport.sendMail({ from: process.env.EMAIL_FROM ?? process.env.SMTP_USER, to, subject, text, html: html ?? undefined });
    return true;
  } catch (e) {
    console.error("sendEmail failed", e);
    return false;
  }
}

/** Run after the response is sent (so customers never wait for SMTP). */
export function queueEmail(job: () => Promise<unknown>) {
  const safe = () => job().catch((e) => console.error("queued email failed", e));
  try { after(safe); } catch { void safe(); }
}
