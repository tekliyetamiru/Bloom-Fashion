// Usage:  npx tsx --env-file=.env scripts/test-email.ts you@gmail.com
// Connects to your SMTP server, then sends a test message and prints the EXACT error if anything is wrong.
import nodemailer from "nodemailer";

const to = process.argv[2];
const { SMTP_HOST, SMTP_PORT = "587", SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
if (!to) { console.error("Give a recipient: npx tsx --env-file=.env scripts/test-email.ts you@gmail.com"); process.exit(1); }
for (const [k, v] of Object.entries({ SMTP_HOST, SMTP_USER, SMTP_PASS })) if (!v) { console.error(`Missing ${k} in .env`); process.exit(1); }

const port = Number(SMTP_PORT);
const transport = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });

(async () => {
  console.log(`Connecting to ${SMTP_HOST}:${port} as ${SMTP_USER} ...`);
  await transport.verify();
  console.log("Login OK. Sending test email...");
  const info = await transport.sendMail({ from: EMAIL_FROM ?? SMTP_USER, to, subject: "Test email from your shop", text: "If you can read this, email sending works." });
  console.log("Sent! Message id:", info.messageId, "\nCheck the inbox (and the spam folder) of", to);
})().catch((e) => { console.error("\nFAILED:", e.message); if (/Invalid login|535|Username and Password/i.test(e.message)) console.error("-> Wrong user/password. For Gmail you need an App Password, not your normal password."); process.exit(1); });
