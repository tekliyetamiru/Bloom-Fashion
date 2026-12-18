import { z } from "zod";
import { db } from "@/lib/db";
import { checkOrigin, fail, ok, readJson } from "@/lib/http";
import { getSessionUser } from "@/lib/session";

const schema = z.object({ productId: z.string() });

/** Toggle: adds the product if absent, removes it if present. */
export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to save favourites.", 401);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request.", 400);
  const { productId } = parsed.data;

  const existing = await db.wishlistItem.findUnique({ where: { userId_productId: { userId: user.id, productId } } });
  if (existing) {
    await db.wishlistItem.delete({ where: { id: existing.id } });
    return ok({ inWishlist: false });
  }
  const product = await db.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true } });
  if (!product) return fail("Product not found.", 404);
  await db.wishlistItem.create({ data: { userId: user.id, productId } });
  return ok({ inWishlist: true });
}
