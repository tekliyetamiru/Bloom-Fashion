import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { Stars } from "@/components/Stars";
import { cardInclude, getCategories, ratingsFor, wishlistIds } from "@/lib/catalog";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getSessionUser();
  const base = { isActive: true } as const;
  const [featured, fresh, popular, offers, cats, reviews, wished] = await Promise.all([
    db.product.findMany({ where: { ...base, isFeatured: true }, take: 4, orderBy: { createdAt: "desc" }, include: cardInclude }),
    db.product.findMany({ where: { ...base, isNewArrival: true }, take: 4, orderBy: { createdAt: "desc" }, include: cardInclude }),
    db.product.findMany({ where: base, take: 4, orderBy: [{ soldCount: "desc" }, { viewCount: "desc" }], include: cardInclude }),
    db.product.findMany({ where: { ...base, discountEtb: { not: null } }, take: 4, orderBy: { createdAt: "desc" }, include: cardInclude }),
    getCategories(),
    db.review.findMany({ where: { isApproved: true, rating: 5, comment: { not: null } }, take: 3, orderBy: { createdAt: "desc" }, include: { user: { select: { fullName: true } }, product: { select: { name: true } } } }),
    wishlistIds(user?.id),
  ]);
  const covers = await Promise.all(cats.map((c) => db.productImage.findFirst({ where: { product: { categoryId: c.id, isActive: true } }, orderBy: { sortOrder: "asc" } })));
  const ids = [...new Set([...featured, ...fresh, ...popular, ...offers].map((p) => p.id))];
  const ratings = await ratingsFor(ids);
  const hero = featured[0]?.images[0]?.url;

  const Row = ({ title, href, items }: { title: string; href: string; items: typeof featured }) =>
    items.length === 0 ? null : (
      <section className="mt-14">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-2xl font-bold">{title}</h2>
          <Link href={href} className="text-sm text-gold hover:text-gold-light">View all →</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((p) => <ProductCard key={p.id} p={p} rating={ratings.get(p.id)} wished={wished.has(p.id)} />)}
        </div>
      </section>
    );

  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="mt-6 grid items-center gap-8 overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-ink-2 to-black p-8 md:grid-cols-2 md:p-12">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-gold">New season</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight md:text-5xl">Style that <span className="gold-text">blooms</span> with you</h1>
          <p className="mt-4 max-w-md text-muted">Dresses, sleepwear, shoes, bags and more — delivered across Ethiopia. Pay in ETB.</p>
          <div className="mt-6 flex gap-3">
            <Link href="/products" className="btn-gold rounded-lg px-6 py-3">Shop now</Link>
            <Link href="/products?sort=newest" className="rounded-lg border border-gold px-6 py-3 text-gold hover:bg-gold/10">New arrivals</Link>
          </div>
          <p className="mt-6 text-sm text-gold">Use code <b>WELCOME10</b> for 10% off orders over ETB 1,000</p>
        </div>
        {hero && (
          <div className="mx-auto aspect-[3/4] w-64 overflow-hidden rounded-2xl border border-gold/40 md:w-72">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hero} alt="Featured" className="h-full w-full object-cover" />
          </div>
        )}
      </section>

      {cats.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-2xl font-bold">Shop by category</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {cats.map((c, i) => (
              <Link key={c.id} href={`/products?category=${c.slug}`} className="group relative aspect-square overflow-hidden rounded-xl border border-gold/20">
                {covers[i] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={covers[i]!.url} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />}
                <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/80 to-transparent p-3"><span className="font-semibold">{c.name}</span></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Row title="Featured" href="/products" items={featured} />
      <Row title="New arrivals" href="/products?sort=newest" items={fresh} />
      <Row title="Special offers" href="/products" items={offers} />
      <Row title="Popular right now" href="/products?sort=popular" items={popular} />
      <RecentlyViewed userId={user?.id} />

      {reviews.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-2xl font-bold">What customers say</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-xl border border-gold/20 bg-ink-2 p-5">
                <Stars avg={r.rating} />
                <blockquote className="mt-2 text-sm text-muted">“{r.comment}”</blockquote>
                <figcaption className="mt-3 text-sm">— {r.user.fullName.split(" ")[0]}, on {r.product.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
