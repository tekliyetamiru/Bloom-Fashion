# Real emails (verification + password reset + order emails)

## 1. Make sure Stage 6 is installed
    npm i nodemailer
(The code that sends mail is in src/lib/email.ts. With no SMTP settings it only prints to the terminal.)

## 2. Option A - Gmail (fastest for testing; ~500 emails/day)
1. Google Account -> Security -> turn on **2-Step Verification**.
2. Google Account -> Security -> **App passwords** -> create one named "shop" -> copy the 16 characters.
3. In `.env` (no spaces in the password):
       SMTP_HOST="smtp.gmail.com"
       SMTP_PORT="587"
       SMTP_USER="yourname@gmail.com"
       SMTP_PASS="abcdefghijklmnop"
       EMAIL_FROM="Bloom Fashion <yourname@gmail.com>"
       APP_URL="http://localhost:3000"
   Gmail always shows your Gmail address as the sender.

## 3. Option B - Brevo (better for a real shop; free 300 emails/day, send from your own domain)
Brevo -> SMTP & API -> SMTP keys. Use host `smtp-relay.brevo.com`, port 587, your Brevo login as SMTP_USER and the
SMTP key as SMTP_PASS. Verify your domain (SPF + DKIM records) so mail doesn't land in spam.

## 4. Test BEFORE using the site
    npx tsx --env-file=.env scripts/test-email.ts yourname@gmail.com
It prints "Login OK" and "Sent!" or the exact error. Then restart `npm run dev` (it only reads .env on start).

## 5. Things to know
- Links in emails use APP_URL. Locally that is http://localhost:3000, so open the email on the SAME computer.
  On the live site set APP_URL to your https domain.
- Check the spam folder the first time.
- Emails are sent after the page responds; failures are logged in the terminal, they never block sign-up.
