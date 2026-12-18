import { cookies } from "next/headers";
import { ProductCard } from "@/components/ProductCard";
import { cardInclude, ratingsFor, wishlistIds } from "@/lib/catalog";
import { db } from "@/lib/db";

export async function RecentlyViewed({ userId, exclude }: { userId?: string | null; exclude?: string }) {
  const raw = (await cookies()).get("rv")?.value ?? "";
  // The cookie is user-controlled: accept only well-formed slugs.
  const slugs = decodeURIComponent(raw).split(",").filter((s) => /^[a-z0-9-]{1,80}$/.test(s) && s !== exclude).slice(0, 4);
  if (!slugs.length) return null;
  const found = await db.product.findMany({ where: { slug: { in: slugs }, isActive: true }, include: cardInclude });
  const items = slugs.map((s) => found.find((p) => p.slug === s)).filter((p): p is NonNullable<typeof p> => !!p);
  if (!items.length) return null;
  const [wished, ratings] = await Promise.all([wishlistIds(userId), ratingsFor(items.map((p) => p.id))]);
  return (
    <section className="mt-14">
      <h2 className="mb-5 text-xl font-bold">Recently viewed</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} p={p} rating={ratings.get(p.id)} wished={wished.has(p.id)} />)}
      </div>
    </section>
  );
}
