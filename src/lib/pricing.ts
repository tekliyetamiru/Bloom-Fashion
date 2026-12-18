import type { Coupon } from "@prisma/client";
import { db } from "./db";

export const num = (d: { toString(): string } | null | undefined) => (d == null ? 0 : Number(d.toString()));
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Effective selling price: discount price when it is a real discount, else list price. */
export function unitPriceOf(p: { priceEtb: { toString(): string }; discountEtb: { toString(): string } | null }) {
  const price = num(p.priceEtb);
  const d = p.discountEtb == null ? null : num(p.discountEtb);
  return d !== null && d > 0 && d < price ? d : price;
}

export function stockStatus(p: { stock: number; lowStockLevel: number }): "out" | "low" | "in" {
  return p.stock <= 0 ? "out" : p.stock <= p.lowStockLevel ? "low" : "in";
}

export function evalCoupon(coupon: Coupon | null, subtotal: number): { discount: number; error?: string } {
  if (!coupon) return { discount: 0 };
  const now = new Date();
  if (!coupon.isActive) return { discount: 0, error: "This coupon is not active." };
  if (coupon.startsAt && coupon.startsAt > now) return { discount: 0, error: "This coupon is not valid yet." };
  if (coupon.expiresAt && coupon.expiresAt < now) return { discount: 0, error: "This coupon has expired." };
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return { discount: 0, error: "This coupon has been fully used." };
  const min = coupon.minOrderEtb ? num(coupon.minOrderEtb) : 0;
  if (subtotal < min) return { discount: 0, error: `Minimum order for this coupon is ETB ${min.toLocaleString()}.` };
  let d = coupon.type === "PERCENT" ? (subtotal * num(coupon.value)) / 100 : num(coupon.value);
  if (coupon.maxDiscountEtb) d = Math.min(d, num(coupon.maxDiscountEtb));
  return { discount: round2(Math.min(d, subtotal)) };
}

export interface CartLine {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  size: string;
  qty: number;
  unit: number;
  listPrice: number;
  lineTotal: number;
  stock: number;
  problem?: string;
}

export interface PricedCart {
  cartId: string;
  lines: CartLine[];
  count: number;
  subtotal: number;
  discount: number;
  couponCode: string | null;
  couponError?: string;
  zone: { id: string; name: string; fee: number; days: number } | null;
  deliveryFee: number | null;
  total: number;
  issues: string[];
}

/** Single source of truth for money: the server always recomputes from DB prices. */
export async function priceCart(userId: string, zoneId?: string | null): Promise<PricedCart> {
  const cart = await db.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: {
      coupon: true,
      items: {
        orderBy: { id: "asc" },
        include: { product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
      },
    },
  });

  const issues: string[] = [];
  const lines: CartLine[] = cart.items.map((it) => {
    const p = it.product;
    let problem: string | undefined;
    if (!p.isActive) problem = "No longer available";
    else if (p.stock <= 0) problem = "Out of stock";
    else if (it.quantity > p.stock) problem = `Only ${p.stock} left`;
    if (problem) issues.push(`${p.name}: ${problem}`);
    const unit = unitPriceOf(p);
    return {
      id: it.id, productId: p.id, name: p.name, slug: p.slug, image: p.images[0]?.url ?? null,
      size: it.size, qty: it.quantity, unit, listPrice: num(p.priceEtb),
      lineTotal: round2(unit * it.quantity), stock: p.stock, problem,
    };
  });

  const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
  const ev = evalCoupon(cart.coupon, subtotal);
  const zoneRow = zoneId ? await db.deliveryZone.findFirst({ where: { id: zoneId, isActive: true } }) : null;
  const zone = zoneRow ? { id: zoneRow.id, name: zoneRow.name, fee: num(zoneRow.feeEtb), days: zoneRow.estimatedDays } : null;
  const deliveryFee = zone ? zone.fee : null;

  return {
    cartId: cart.id,
    lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    subtotal,
    discount: ev.discount,
    couponCode: cart.coupon?.code ?? null,
    couponError: ev.error,
    zone,
    deliveryFee,
    total: round2(subtotal - ev.discount + (deliveryFee ?? 0)),
    issues,
  };
}
