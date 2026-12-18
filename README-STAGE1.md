# Stage 1 - Foundation

## Setup (run locally)
1. `npm install`
2. `cp .env.example .env` and fill in values:
   - DATABASE_URL: your Neon **pooled** URL. Delete `&channel_binding=require`.
   - DIRECT_URL: same URL with `-pooler` removed from the hostname.
   - SESSION_SECRET: `openssl rand -base64 48`
   - CHAPA_DEMO_*: your Chapa test keys.
3. `npx prisma db push`   (creates all tables in Neon)
4. `npm run db:seed`      (roles, admin, zones, categories, products, coupon)
5. `npm run dev` -> http://localhost:3000 should list the seeded products.

## Security notes
- `.env` is git-ignored. Never commit it or paste secrets in chat.
- Rotate any credential that has been shared in plain text.
- Change the seeded admin password after first login.
- Chapa secrets are read server-side only (`src/lib/chapa-config.ts`).
