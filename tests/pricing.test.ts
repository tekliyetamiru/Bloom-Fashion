// Needs the generated Prisma client (run `npx prisma generate` first). No database connection is made.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Coupon } from "@prisma/client";
import { evalCoupon, stockStatus, unitPriceOf } from "../src/lib/pricing";

const coupon = (o: Partial<Coupon>): Coupon => ({ id: "c", code: "X", description: null, type: "PERCENT", value: 10 as never, minOrderEtb: null, maxDiscountEtb: null, usageLimit: null, usedCount: 0, startsAt: null, expiresAt: null, isActive: true, createdAt: new Date(), ...o });

test("effective price", () => {
  assert.equal(unitPriceOf({ priceEtb: 1000, discountEtb: 800 }), 800);
  assert.equal(unitPriceOf({ priceEtb: 1000, discountEtb: null }), 1000);
  assert.equal(unitPriceOf({ priceEtb: 1000, discountEtb: 1200 }), 1000); // a "discount" above the price is ignored
});

test("stock status", () => {
  assert.equal(stockStatus({ stock: 0, lowStockLevel: 5 }), "out");
  assert.equal(stockStatus({ stock: 5, lowStockLevel: 5 }), "low");
  assert.equal(stockStatus({ stock: 6, lowStockLevel: 5 }), "in");
});

test("coupon rules", () => {
  assert.equal(evalCoupon(coupon({}), 2000).discount, 200);
  assert.equal(evalCoupon(coupon({ maxDiscountEtb: 100 as never }), 2000).discount, 100);
  assert.equal(evalCoupon(coupon({ type: "FIXED", value: 5000 as never }), 2000).discount, 2000); // never more than the subtotal
  assert.ok(evalCoupon(coupon({ minOrderEtb: 1000 as never }), 500).error);
  assert.ok(evalCoupon(coupon({ isActive: false }), 2000).error);
  assert.ok(evalCoupon(coupon({ expiresAt: new Date(Date.now() - 1000) }), 2000).error);
  assert.ok(evalCoupon(coupon({ startsAt: new Date(Date.now() + 86400000) }), 2000).error);
  assert.ok(evalCoupon(coupon({ usageLimit: 3, usedCount: 3 }), 2000).error);
  assert.equal(evalCoupon(null, 2000).discount, 0);
});
