import { z } from "zod";
import { db } from "@/lib/db";
import { checkOrigin, fail, ok, readJson } from "@/lib/http";
import { priceCart } from "@/lib/pricing";
import { getSessionUser } from "@/lib/session";

const MAX_QTY = 10;
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), productId: z.string(), size: z.string().max(20).optional(), quantity: z.number().int().min(1).max(MAX_QTY).default(1), zone: z.string().optional() }),
  z.object({ action: z.literal("set"), itemId: z.string(), quantity: z.number().int().min(0).max(MAX_QTY), zone: z.string().optional() }),
  z.object({ action: z.literal("remove"), itemId: z.string(), zone: z.string().optional() }),
]);

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);
  const zone = new URL(req.url).searchParams.get("zone");
  return ok({ cart: await priceCart(user.id, zone) });
}

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to use your cart.", 401);
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request.", 400);
  const b = parsed.data;

  const cart = await db.cart.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });

  if (b.action === "add") {
    const product = await db.product.findFirst({ where: { id: b.productId, isActive: true } });
    if (!product) return fail("Product not found.", 404);
    const size = b.size ?? "";
    if (product.sizes.length > 0 && !product.sizes.includes(size)) return fail("Please choose a size.", 400);
    if (product.sizes.length === 0 && size) return fail("This product has no sizes.", 400);
    if (product.stock <= 0) return fail("Sorry, this product is out of stock.", 409);
    const existing = await db.cartItem.findUnique({ where: { cartId_productId_size: { cartId: cart.id, productId: product.id, size } } });
    const qty = Math.min((existing?.quantity ?? 0) + b.quantity, MAX_QTY);
    if (qty > product.stock) return fail(`Only ${product.stock} left in stock.`, 409);
    await db.cartItem.upsert({
      where: { cartId_productId_size: { cartId: cart.id, productId: product.id, size } },
      update: { quantity: qty },
      create: { cartId: cart.id, productId: product.id, size, quantity: qty },
    });
  } else {
    const item = await db.cartItem.findFirst({ where: { id: b.itemId, cartId: cart.id }, include: { product: true } });
    if (!item) return fail("Item not found in your cart.", 404);
    if (b.action === "remove" || b.quantity === 0) {
      await db.cartItem.delete({ where: { id: item.id } });
    } else {
      if (b.quantity > item.product.stock) return fail(`Only ${item.product.stock} left in stock.`, 409);
      await db.cartItem.update({ where: { id: item.id }, data: { quantity: b.quantity } });
    }
  }
  return ok({ cart: await priceCart(user.id, b.zone) });
}
