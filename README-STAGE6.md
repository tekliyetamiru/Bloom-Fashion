# Stage 6 - Reports, emails, public pages, hardening, deployment

## Install
1. npm i nodemailer exceljs pdf-lib   and   npm i -D @types/nodemailer
2. Unzip, copy everything into the project root (merge `src/`). It OVERWRITES many earlier files
   (rate limiter is now async: auth, checkout, coupon, payment and upload routes; layout pieces;
   order-flow; payments; home and product pages; next.config.mjs; .env.example).
   Do not mix with older copies of those files.
3. Add the new variables from .env.example to your own .env (SMTP_*, UPSTASH_* optional locally, CRON_SECRET).
4. Restart `npm run dev`. No database change.

## Test
- `npx prisma generate` then `npx tsx --test tests/*.test.ts` (all tests should pass).
- Admin -> Reports: every report type, then Excel and PDF downloads.
- Place an order: without SMTP the "email" prints in the terminal; with SMTP it arrives in the inbox.
- Visit a few products, then the homepage: "Recently viewed" appears.
- /about /faq /terms /privacy and the footer links.
- Cron (local): curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/expire-orders
