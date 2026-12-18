# Stage 3 - Storefront

## Install
1. Unzip and copy everything into your project root. Allow overwrite of:
   prisma/schema.prisma, src/app/layout.tsx, src/app/page.tsx, src/middleware.ts
2. Stop the dev server, then run:
     npx prisma db push                      # adds product sizes; carts/orders get size support
     npx tsx prisma/seed-fashion.ts          # replaces demo products with your 13 fashion products
     npm run dev
   (If db push warns about a unique constraint on CartItem, accept - carts are empty.)

## Placeholders to replace
- All PRICES, STOCK and SIZES in prisma/seed-fashion.ts are placeholders. Edit the file and re-run after
  deleting the products in `npx prisma studio`, or edit them directly in Studio (admin panel arrives in Stage 5).
- Telegram link: SiteSetting key `telegramLink` (currently https://t.me/your_support_username).

## Test checklist
1. Home: hero, categories, featured/new/offers/popular rows.
2. /products: search "jeans", filter category Shoes, price 1000-2500, sort, in-stock only, pagination.
3. Product page: gallery, size picker required, low-stock (Gold Buckle Slides), sold-out (Fur Slippers).
4. Cart: add 2 sizes of the same item (separate lines), +/-, remove, pick delivery zone, apply WELCOME10.
5. Wishlist heart on cards and product page; /wishlist.
6. Checkout (+251 phone validation, zone required) -> Place order -> order page with timeline.
7. Cancel the order -> stock goes back up (check product page / Prisma Studio InventoryTransaction).
