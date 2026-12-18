# Deployment guide (Vercel + Neon + Chapa)

## 0. Before you start
- **Vercel's free "Hobby" plan is for non-commercial use only.** A real shop needs the Pro plan (about $20/month),
  or host the app yourself on a VPS (`npm run build && npm start` behind Nginx/Caddy + HTTPS).
- Buy/connect your domain. Chapa live mode and webhooks need a public **https** URL.

## 1. Database: new Neon project in Frankfurt (recommended)
Your current database is in us-east-2, far from Ethiopia, which is why pages feel slow.
1. neon.tech -> New project -> Region **AWS Europe (Frankfurt) eu-central-1**.
2. Copy the *pooled* string into DATABASE_URL (add `&pgbouncer=true&connect_timeout=30`, remove `channel_binding=require`)
   and the *direct* string (host without `-pooler`) into DIRECT_URL.
3. Create the tables with real migrations (do this locally, once, with the new URLs in `.env`):
       npx prisma migrate dev --name init
   Commit the generated `prisma/migrations` folder.
4. Seed (roles, admin, delivery zones, categories, settings):
       npm run db:seed
   Then add your real products in the admin panel (or run `npx tsx prisma/seed-fashion.ts` for the sample set and edit them).
   **Sign in and change the admin password immediately** (use "Forgot password" once SMTP works).

## 2. Install the new packages (Stage 6)
    npm i nodemailer exceljs pdf-lib
    npm i -D @types/nodemailer
In package.json set:
    "postinstall": "prisma generate",
    "build": "prisma migrate deploy && prisma generate && next build",
    "test": "tsx --test tests/*.test.ts"

## 3. Third-party accounts
| Service | What for | Where the values go |
|---|---|---|
| Chapa (live keys) | real payments | CHAPA_LIVE_* |
| Cloudinary | product photos (uploads fail in production without it) | CLOUDINARY_* |
| SMTP (Gmail app password / Brevo / Mailgun) | order + password emails | SMTP_*, EMAIL_FROM |
| Upstash Redis (free) | rate limiting across servers | UPSTASH_REDIS_REST_URL / _TOKEN |

## 4. Vercel
1. Push the project to a **private** GitHub repo (`.env` is git-ignored - never commit it).
2. Vercel -> Add New Project -> import the repo -> add **all** variables from `.env.example`
   (APP_URL = your https domain, CRON_SECRET = long random string).
3. `vercel.json` already pins functions to Frankfurt (`fra1`) next to Neon and schedules the daily
   job that cancels unpaid orders after 24h and returns their stock.
4. Deploy, then open the site and run through the checklist below.

## 5. Chapa
1. Dashboard (test mode) -> Settings -> Webhooks: `https://YOUR-DOMAIN/api/payments/webhook` + a secret
   -> same secret in CHAPA_DEMO_WEBHOOK_SECRET. Do a full demo purchase on the deployed site.
2. When ready for real money: put live keys in CHAPA_LIVE_*, repeat the webhook setup in live mode with
   CHAPA_LIVE_WEBHOOK_SECRET, redeploy, then **Admin -> Payments -> enable Live** and disable Demo.
   The yellow DEMO banner disappears by itself.
3. Make one small real purchase yourself and confirm: order Confirmed, email received, money in Chapa.

## 6. Go-live checklist
- [ ] Real prices, stock, sizes and photos entered; sample products removed
- [ ] Settings page: Telegram link, phone, email, social links
- [ ] Terms, Privacy: [bracketed] placeholders completed and reviewed by a lawyer
- [ ] Admin password changed; only trusted people have ADMIN role
- [ ] Demo payments disabled, Live enabled and tested with a real small order
- [ ] Emails arrive (register, order placed, payment, shipped)
- [ ] Cron works: Vercel -> project -> Cron Jobs -> run `expire-orders` once (should return ok:true)
- [ ] Neon backups: Neon keeps point-in-time history; also take a manual export before launch
- [ ] `npm audit` reviewed (`npm audit fix`, no `--force` without testing)
- [ ] Rotate any key/password that was ever pasted into a chat or email

## 7. Operating notes
- Refunds: do them in the Chapa dashboard, then use "Mark refund as sent" on the cancelled order.
- Webhook failures are harmless: the customer's return page and the admin "Re-verify" button also settle payments.
- PDF reports show non-Latin text (e.g. Amharic) as "?"; Excel exports keep full Unicode.
- Backups of product photos live in Cloudinary; the database is in Neon.
