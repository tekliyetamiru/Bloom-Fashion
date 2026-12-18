import { emailHtml, escapeHtml as e } from "./email";

const base = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const button = (href: string, label: string) =>
  `<p><a href="${e(href)}" style="display:inline-block;background:#d4af37;color:#0b0b0b;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${e(label)}</a></p>
   <p style="font-size:12px;color:#aaa">If the button doesn't work, copy this link into your browser:<br><span style="word-break:break-all">${e(href)}</span></p>`;

export function verifyEmailMessage(name: string, token: string) {
  const link = `${base()}/api/auth/verify-email?token=${token}`;
  return {
    subject: "Verify your email address",
    text: `Welcome, ${name}!\n\nPlease verify your email address (link valid for 24 hours):\n${link}\n\nIf you didn't create an account, ignore this email.`,
    html: emailHtml("Verify your email", `<p>Welcome, ${e(name)}! Please confirm your email address to finish setting up your account.</p>${button(link, "Verify my email")}<p style="font-size:12px;color:#aaa">This link is valid for 24 hours. If you didn't create an account, you can ignore this email.</p>`),
  };
}

export function resetPasswordMessage(token: string) {
  const link = `${base()}/reset-password?token=${token}`;
  return {
    subject: "Reset your password",
    text: `We received a request to reset your password.\n\nChoose a new password (link valid for 1 hour):\n${link}\n\nIf you didn't ask for this, ignore this email — your password stays the same.`,
    html: emailHtml("Reset your password", `<p>We received a request to reset your password.</p>${button(link, "Choose a new password")}<p style="font-size:12px;color:#aaa">This link is valid for 1 hour and can be used once. If you didn't ask for this, ignore this email — your password stays the same.</p>`),
  };
}
