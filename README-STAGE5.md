# Stage 5 - Admin panel

## Install
1. Unzip, copy everything into the project root (merge `src/`). Overwrites: admin/page.tsx,
   api/admin/payment-config/route.ts, lib/auth-api.ts, components/SiteChrome.tsx, products/[slug]/page.tsx.
2. No schema change, no new packages. Restart `npm run dev`.
3. Image uploads:
   - Local dev works without Cloudinary (saved to public/uploads - add `public/uploads` to .gitignore).
   - For production set CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET in the server env.

## Test checklist (sign in as admin)
1. /admin dashboard: cards, revenue chart, order statuses, best sellers, low stock.
2. Products: add a product with 2-3 photos, sizes, specs; edit it; hide/show; delete (blocked if ordered).
3. Categories: add, edit (with image), delete (blocked while it has products).
4. Inventory: add stock, remove stock, set total; open History; try making stock negative (must be refused).
5. Place a customer order (Chapa demo pay) -> Orders: Confirm -> Processing -> Shipped -> Delivered.
   Try Reject on a paid order: you get a "refund required" message; then use "Mark refund as sent".
6. Customer, after Delivered: product page now shows the review form; submit; Reviews: hide / delete.
7. Customers: search, open profile, deactivate (they're signed out), super admin: change role.
8. Delivery: edit a fee, add an area, check checkout shows it. Coupons: create / edit / disable.
9. Settings (super admin): set the real Telegram link; check homepage button, footer, /contact.
10. Audit log shows every action above.
