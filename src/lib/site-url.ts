/**
 * The public address of the site, used to build links in emails and payment redirects.
 * Order of preference:
 *   1. APP_URL, if it is set to a real address (not localhost / a placeholder, when in production)
 *   2. Vercel's own production domain variable
 *   3. The URL of the current Vercel deployment
 *   4. http://localhost:3000 (local development only)
 * It is deliberately NOT taken from the incoming request: a forged Host header could otherwise
 * make password-reset emails point at an attacker's site.
 */
export function siteUrl(): string {
  const clean = (v?: string) => (v ?? "").trim().replace(/\/$/, "");
  const env = clean(process.env.APP_URL);
  const looksLocal = /localhost|127\.0\.0\.1|placeholder/i.test(env);
  const prod = process.env.NODE_ENV === "production";
  if (env && !(prod && looksLocal)) return env;
  const prodHost = clean(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (prodHost) return `https://${prodHost.replace(/^https?:\/\//, "")}`;
  const deployHost = clean(process.env.VERCEL_URL);
  if (deployHost) return `https://${deployHost.replace(/^https?:\/\//, "")}`;
  return env || "http://localhost:3000";
}
