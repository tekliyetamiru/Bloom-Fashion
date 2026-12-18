# Stage 4 - Chapa payments

## Install
1. Unzip, copy everything into the project root (merge `src/`). Overwrites: layout.tsx, middleware.ts,
   checkout/page.tsx, orders/[id]/page.tsx, admin/page.tsx, components/CheckoutForm.tsx.
2. No schema change, no new packages. Restart `npm run dev`.
3. .env must contain: APP_URL="http://localhost:3000" and the CHAPA_DEMO_* test keys.
   CHAPA_DEMO_WEBHOOK_SECRET may stay empty (Chapa then signs with your secret key).

## Test (local, no tunnel needed)
1. Sign in as admin -> /admin/payments -> make sure "Chapa Demo" shows "Keys configured" and is Enabled.
2. As a customer: add a product -> checkout -> "Place order & pay" -> Chapa test checkout opens.
   Use the test credentials from Chapa's docs (developer.chapa.co -> Testing).
3. Success -> you land on /payment/result/<ref>: "Payment successful", order becomes CONFIRMED.
4. Failure: use a failing test credential from the docs -> "Payment failed" + Try again.
5. Cancel: on the Chapa page go back / close it, then open My orders -> order -> "Cancel this payment attempt".
6. Admin -> /admin/payments: Demo tab lists all attempts; "Re-verify" re-checks with Chapa.
7. Customer /payments shows payment history.

## Webhooks (needs a public https URL)
Chapa cannot reach localhost. The return page already settles payments locally. For webhooks:
- Deploy (or tunnel with ngrok / cloudflared), set APP_URL to the public https URL.
- Chapa dashboard (test mode first) -> Settings -> Webhooks: URL = https://YOUR-DOMAIN/api/payments/webhook
  and set a webhook secret; put the same value in CHAPA_DEMO_WEBHOOK_SECRET / CHAPA_LIVE_WEBHOOK_SECRET.

## Going live
1. Put live keys in CHAPA_LIVE_* (server env only). Live keys must NOT contain "TEST".
2. /admin/payments -> enable Live (asks for confirmation). Disable Demo for real customers.
3. The yellow DEMO banner disappears automatically once Live is enabled.

## Safety rules implemented
- Orders become paid ONLY after server-side verify with Chapa + tx_ref/currency/amount match.
- Return URL, callback query params and webhook bodies are never trusted - they only trigger verification.
- Atomic claim -> a payment can be marked paid exactly once (webhook + return page can race safely).
- Webhook signature checked + each event stored once (idempotency) + 200 returned to stop retries.
- Demo key can't be used in Live mode and vice versa; secrets stay in env vars only.
- Paid-but-cancelled orders and mismatched amounts notify admins instead of being silently accepted.
