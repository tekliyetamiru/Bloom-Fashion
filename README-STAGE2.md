# Stage 2 - Accounts & Security

Copy the contents of this folder into your project root (merge `src/`; overwrite `src/app/page.tsx`).
No new npm packages and no schema changes are needed. Restart `npm run dev`.

## Test checklist
1. /register -> create an account (phone optional: try 0911234567 and a bad one like 12345).
2. Terminal prints the email-verification link; open it -> /account shows "verified".
3. Sign out, sign in again. Wrong password 9 times -> rate-limited.
4. /forgot-password -> terminal prints the reset link -> set a new password -> sign in.
5. While signed in as a customer, open /admin -> you are redirected to /account.
6. Sign in with your seeded admin (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD) -> /admin works.
7. Signed out, open /account -> redirected to /login?next=/account.

## Design notes
- Sessions: random 256-bit token in an HttpOnly, SameSite=Lax cookie; only a SHA-256 hash is stored in DB.
- Passwords: bcrypt (12 rounds). Reset signs the user out of all devices.
- CSRF: Origin check on all POST routes + SameSite cookies.
- Login does not reveal whether an email exists; password reset is likewise uniform.
- Rate limiter is in-memory: replace with Upstash Redis before deploying to Vercel.
- Authorization lives in requireUser/requireAdmin (server); middleware is only a first gate.
