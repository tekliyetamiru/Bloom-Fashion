"use server";

import { z } from "zod";
import { type Result, done, fail } from "@/lib/admin";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const schema = z.object({ productId: z.string(), rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().max(800).default("") });

/** Customers can review only products from an order that was actually DELIVERED to them, once each. */
export async function submitReview(_: Result | null, fd: FormData): Promise<Result> {
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to leave a review.");
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail("Choose a rating from 1 to 5.");
  const bought = await db.orderItem.count({ where: { productId: parsed.data.productId, order: { userId: user.id, status: "DELIVERED" } } });
  if (!bought) return fail("You can review a product after your order has been delivered.");
  const exists = await db.review.findUnique({ where: { userId_productId: { userId: user.id, productId: parsed.data.productId } } });
  if (exists) return fail("You have already reviewed this product.");
  await db.review.create({ data: { userId: user.id, productId: parsed.data.productId, rating: parsed.data.rating, comment: parsed.data.comment || null } });
  return done("Thank you for your review!");
}
