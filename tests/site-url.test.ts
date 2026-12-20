import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { siteUrl } from "../src/lib/site-url";

const KEYS = ["APP_URL", "NODE_ENV", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_URL"] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
const set = (o: Record<string, string | undefined>) => { for (const k of KEYS) delete process.env[k]; for (const [k, v] of Object.entries(o)) if (v !== undefined) (process.env as Record<string, string>)[k] = v; };
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else (process.env as Record<string, string>)[k] = saved[k]!; } });

test("uses APP_URL when it is a real address (trailing slash removed)", () => {
  set({ APP_URL: "https://shop.example.com/", NODE_ENV: "production" });
  assert.equal(siteUrl(), "https://shop.example.com");
});
test("in production, localhost/placeholder APP_URL falls back to Vercel's production domain", () => {
  set({ APP_URL: "http://localhost:3000", NODE_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "bloom.vercel.app" });
  assert.equal(siteUrl(), "https://bloom.vercel.app");
  set({ APP_URL: "https://placeholder.vercel.app", NODE_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "bloom.vercel.app" });
  assert.equal(siteUrl(), "https://bloom.vercel.app");
});
test("falls back to the deployment URL, then localhost", () => {
  set({ NODE_ENV: "production", VERCEL_URL: "bloom-abc123.vercel.app" });
  assert.equal(siteUrl(), "https://bloom-abc123.vercel.app");
  set({ NODE_ENV: "development" });
  assert.equal(siteUrl(), "http://localhost:3000");
});
test("local development keeps localhost", () => {
  set({ APP_URL: "http://localhost:3000", NODE_ENV: "development" });
  assert.equal(siteUrl(), "http://localhost:3000");
});
