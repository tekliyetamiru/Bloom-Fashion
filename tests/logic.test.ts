import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeEthiopianPhone } from "../src/lib/phone";
import { csvSafe, dayKey, fileSafe, parseRange, pdfSafe, periodKey } from "../src/lib/report-utils";
import { rateLimit } from "../src/lib/rate-limit";

test("Ethiopian phone numbers normalise to +251", () => {
  for (const ok of ["0911234567", "+251911234567", "251911234567", "911234567", "0711234567", "+251 91 123 4567", "091-123-4567"]) {
    assert.ok(normalizeEthiopianPhone(ok)?.startsWith("+251"), ok);
  }
  assert.equal(normalizeEthiopianPhone("0911234567"), "+251911234567");
  for (const bad of ["12345", "0811234567", "+2519112345", "abc", "", "+25191123456789", "0911234567890"]) {
    assert.equal(normalizeEthiopianPhone(bad), null, bad);
  }
});

test("dates use Ethiopian local time (UTC+3)", () => {
  assert.equal(dayKey(new Date("2026-12-12T22:00:00Z")), "2026-12-13"); // 01:00 next day in Addis
  assert.equal(dayKey(new Date("2026-12-12T20:59:00Z")), "2026-12-12");
});

test("period grouping", () => {
  const d = new Date("2026-12-12T10:00:00Z"); // a Saturday
  assert.equal(periodKey(d, "day"), "2026-12-12");
  assert.equal(periodKey(d, "month"), "2026-12");
  assert.equal(periodKey(d, "year"), "2026");
  assert.equal(periodKey(d, "week"), "Week of 2026-12-07"); // the Monday
  assert.equal(periodKey(new Date("2026-12-07T05:00:00Z"), "week"), "Week of 2026-12-07");
});

test("report range parsing is safe", () => {
  const { start, end } = parseRange("2026-12-01", "2026-12-31");
  assert.equal(start.toISOString(), "2026-11-30T21:00:00.000Z"); // 00:00 Addis
  assert.equal(end.toISOString(), "2026-12-31T20:59:59.999Z"); // 23:59:59 Addis
  const swapped = parseRange("2026-12-31", "2026-12-01");
  assert.ok(swapped.start < swapped.end);
  const junk = parseRange("not-a-date", "'; DROP TABLE");
  assert.ok(!isNaN(+junk.start) && !isNaN(+junk.end));
  const huge = parseRange("2000-01-01", "2026-12-31");
  assert.ok(huge.end.getTime() - huge.start.getTime() <= 1100 * 86_400_000 + 1);
});

test("spreadsheet formula injection is neutralised", () => {
  for (const evil of ["=HYPERLINK(\"http://x\")", "+1+1", "-2+3", "@SUM(A1)"]) assert.equal(csvSafe(evil), `'${evil}`);
  assert.equal(csvSafe("Abebe"), "Abebe");
  assert.equal(csvSafe(42), 42);
});

test("pdf text is made safe for built-in fonts", () => {
  assert.equal(pdfSafe("Abebe ሰላም Kebede"), "Abebe ??? Kebede");
  assert.equal(fileSafe("Best-selling products 2026!"), "best-selling-products-2026");
});

test("rate limiter blocks after the limit (memory fallback)", async () => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  const key = `t-${Math.random()}`;
  for (let i = 0; i < 3; i++) assert.equal(await rateLimit(key, 3, 60_000), true);
  assert.equal(await rateLimit(key, 3, 60_000), false);
  assert.equal(await rateLimit(`${key}-other`, 3, 60_000), true);
});
