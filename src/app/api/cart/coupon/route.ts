import { z } from "zod";
import { db } from "@/lib/db";
import { checkOrigin, fail, ok, readJson } from "@/lib/http";
import { evalCoupon, priceCart } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/session";

const schema = z.object({ code: z.string().trim().min(1).max(40), zone: z.string().optional() });

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);
  if (!rateLimit(`coupon:${user.id}`, 15, 10 * 60 * 1000)) return fail("Too many attempts. Try again shortly.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Enter a coupon code.", 400);

  const coupon = await db.coupon.findUnique({ where: { code: parsed.data.code.toUpperCase() } });
  if (!coupon) return fail("Invalid coupon code.", 404);
  const current = await priceCart(user.id, parsed.data.zone);
  const ev = evalCoupon(coupon, current.subtotal);
  if (ev.error) return fail(ev.error, 400);
  await db.cart.update({ where: { id: current.cartId }, data: { couponId: coupon.id } });
  return ok({ cart: await priceCart(user.id, parsed.data.zone) });
}

export async function DELETE(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);
  const zone = new URL(req.url).searchParams.get("zone");
  await db.cart.updateMany({ where: { userId: user.id }, data: { couponId: null } });
  return ok({ cart: await priceCart(user.id, zone) });
}
