import Link from "next/link";
import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { cardInclude, ratingsFor } from "@/lib/catalog";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Wishlist" };
export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const user = await requireUser("/wishlist");
  const items = await db.wishlistItem.findMany({ where: { userId: user.id, product: { isActive: true } }, orderBy: { createdAt: "desc" }, include: { product: { include: cardInclude } } });
  const ratings = await ratingsFor(items.map((i) => i.productId));
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">My wishlist</h1>
      {items.length === 0 ? (
        <div className="rounded-xl border border-gold/20 bg-ink-2 p-12 text-center">
          <p className="text-5xl">♡</p>
          <p className="mt-3 font-semibold">Your wishlist is empty</p>
          <p className="text-sm text-muted">Tap the heart on any product to save it here.</p>
          <Link href="/products" className="btn-gold mt-6 inline-block rounded-lg px-6 py-2.5">Browse products</Link>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">Open a product to choose a size and move it to your cart.</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((i) => <ProductCard key={i.id} p={i.product} rating={ratings.get(i.productId)} wished />)}
          </div>
        </>
      )}
    </main>
  );
}
