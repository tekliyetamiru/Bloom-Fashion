import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import type { Metadata } from "next";
import { AddToCart } from "@/components/AddToCart";
import { Gallery } from "@/components/Gallery";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { TrackView } from "@/components/TrackView";
import { ReviewForm } from "@/components/ReviewForm";
import { ProductCard } from "@/components/ProductCard";
import { Stars } from "@/components/Stars";
import { WishlistButton } from "@/components/WishlistButton";
import { cardInclude, ratingsFor, wishlistIds } from "@/lib/catalog";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { num, stockStatus, unitPriceOf } from "@/lib/pricing";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await db.product.findUnique({ where: { slug }, select: { name: true, shortDesc: true } });
  return p ? { title: p.name, description: p.shortDesc ?? undefined } : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await db.product.findFirst({
    where: { slug, isActive: true },
    include: { images: { orderBy: { sortOrder: "asc" } }, category: true, reviews: { where: { isApproved: true }, orderBy: { createdAt: "desc" }, take: 10, include: { user: { select: { fullName: true } } } } },
  });
  if (!product) notFound();
  after(() => db.product.update({ where: { id: product.id }, data: { viewCount: { increment: 1 } } }).catch(() => {}));

  const user = await getSessionUser();
  const [related, wished, agg] = await Promise.all([
    db.product.findMany({ where: { isActive: true, categoryId: product.categoryId, id: { not: product.id } }, take: 4, include: cardInclude }),
    wishlistIds(user?.id),
    db.review.aggregate({ where: { productId: product.id, isApproved: true }, _avg: { rating: true }, _count: true }),
  ]);
  const relRatings = await ratingsFor(related.map((r) => r.id));

  const canReview = user
    ? (await db.orderItem.count({ where: { productId: product.id, order: { userId: user.id, status: "DELIVERED" } } })) > 0 &&
      !(await db.review.findUnique({ where: { userId_productId: { userId: user.id, productId: product.id } } }))
    : false;

  const price = unitPriceOf(product);
  const list = num(product.priceEtb);
  const onSale = price < list;
  const status = stockStatus(product);
  const specs = product.specifications && typeof product.specifications === "object" && !Array.isArray(product.specifications)
    ? Object.entries(product.specifications as Record<string, unknown>) : [];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <TrackView slug={product.slug} />
      <nav className="mb-6 text-sm text-muted">
        <Link href="/products" className="hover:text-gold">Shop</Link> / <Link href={`/products?category=${product.category.slug}`} className="hover:text-gold">{product.category.name}</Link> / <span className="text-white">{product.name}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2">
        <Gallery images={product.images} name={product.name} />
        <div className="space-y-5">
          <div>
            <h1 className="text-3xl font-bold">{product.name}</h1>
            <div className="mt-2 flex items-center gap-3">
              {agg._count > 0 ? <Stars avg={agg._avg.rating ?? 0} count={agg._count} /> : <span className="text-sm text-muted">No reviews yet</span>}
              <span className="text-sm text-muted">SKU: {product.sku}</span>
            </div>
          </div>
          <p className="text-3xl font-bold text-gold">
            {formatETB(price)} {onSale && <span className="ml-2 text-lg font-normal text-muted line-through">{formatETB(list)}</span>}
            {onSale && <span className="ml-3 rounded bg-gold px-2 py-0.5 align-middle text-sm text-ink">Save {Math.round((1 - price / list) * 100)}%</span>}
          </p>
          <p className={`text-sm font-medium ${status === "out" ? "text-red-400" : status === "low" ? "text-orange-400" : "text-green-400"}`}>
            {status === "out" ? "Out of stock" : status === "low" ? `Low stock — only ${product.stock} left` : "In stock"}
          </p>
          <p className="text-muted">{product.shortDesc}</p>
          <AddToCart productId={product.id} sizes={product.sizes} stock={product.stock} />
          <WishlistButton productId={product.id} initial={wished.has(product.id)} label />
          <p className="text-xs text-muted">Category: {product.category.name}</p>
        </div>
      </div>

      <section className="mt-12 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-xl font-bold">Description</h2>
          <p className="whitespace-pre-line text-muted">{product.description}</p>
        </div>
        {specs.length > 0 && (
          <div>
            <h2 className="mb-3 text-xl font-bold">Specifications</h2>
            <dl className="divide-y divide-white/10 rounded-xl border border-gold/20 bg-ink-2 text-sm">
              {specs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right">{String(v)}</dd></div>
              ))}
            </dl>
          </div>
        )}
      </section>

      <section className="mt-12">
        <h2 className="mb-3 text-xl font-bold">Customer reviews</h2>
        {canReview && <ReviewForm productId={product.id} />}
        {product.reviews.length === 0 ? (
          <p className="text-sm text-muted">No reviews yet. Customers who have received this product will be able to review it.</p>
        ) : (
          <div className="space-y-3">
            {product.reviews.map((r) => (
              <div key={r.id} className="rounded-xl border border-gold/20 bg-ink-2 p-4">
                <div className="flex items-center justify-between"><Stars avg={r.rating} /><span className="text-xs text-muted">{r.user.fullName.split(" ")[0]} · {r.createdAt.toLocaleDateString("en-GB")}</span></div>
                {r.comment && <p className="mt-2 text-sm text-muted">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <RecentlyViewed userId={user?.id} exclude={product.slug} />

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-xl font-bold">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} p={p} rating={relRatings.get(p.id)} wished={wished.has(p.id)} />)}
          </div>
        </section>
      )}
    </main>
  );
}
