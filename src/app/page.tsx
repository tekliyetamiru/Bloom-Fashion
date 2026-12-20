import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { IconBox, IconChat, IconLock, IconTruck } from "@/components/Icons";
import { Stars } from "@/components/Stars";
import { cardInclude, getCategories, ratingsFor, wishlistIds } from "@/lib/catalog";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getSessionUser();
  const base = { isActive: true } as const;
  const [featured, fresh, popular, offers, cats, reviews, wished, promo] = await Promise.all([
    db.product.findMany({ where: { ...base, isFeatured: true }, take: 4, orderBy: { createdAt: "desc" }, include: cardInclude }),
    db.product.findMany({ where: { ...base, isNewArrival: true }, take: 4, orderBy: { createdAt: "desc" }, include: cardInclude }),
    db.product.findMany({ where: base, take: 4, orderBy: [{ soldCount: "desc" }, { viewCount: "desc" }], include: cardInclude }),
    db.product.findMany({ where: { ...base, discountEtb: { not: null } }, take: 4, orderBy: { createdAt: "desc" }, include: cardInclude }),
    getCategories(),
    db.review.findMany({ where: { isApproved: true, rating: 5, comment: { not: null } }, take: 3, orderBy: { createdAt: "desc" }, include: { user: { select: { fullName: true } }, product: { select: { name: true } } } }),
    wishlistIds(user?.id),
    // The banner only appears while a real, active, unexpired welcome coupon exists.
    db.coupon.findFirst({ where: { code: "WELCOME10", isActive: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] } }),
  ]);
  const covers = await Promise.all(cats.map((c) => db.productImage.findFirst({ where: { product: { categoryId: c.id, isActive: true } }, orderBy: { sortOrder: "asc" } })));
  const ids = [...new Set([...featured, ...fresh, ...popular, ...offers].map((p) => p.id))];
  const ratings = await ratingsFor(ids);
  const heroImgs = [...featured, ...fresh].map((p) => p.images[0]?.url).filter((u, i, a): u is string => !!u && a.indexOf(u) === i).slice(0, 2);

  const Row = ({ title, href, items }: { title: string; href: string; items: typeof featured }) =>
    items.length === 0 ? null : (
      <section className="mt-14 md:mt-20">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="section-title">{title}</h2>
          <Link href={href} className="whitespace-nowrap text-sm text-gold transition hover:text-gold-light">View all →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {items.map((p) => <ProductCard key={p.id} p={p} rating={ratings.get(p.id)} wished={wished.has(p.id)} />)}
        </div>
      </section>
    );

  const trust = [
    [<IconTruck key="t" />, "Delivery across Ethiopia", "Fast, tracked delivery"],
    [<IconLock key="l" />, "Secure payment", "Pay safely with Chapa"],
    [<IconChat key="c" />, "Telegram support", "We reply quickly"],
    [<IconBox key="b" />, "Track your order", "From packing to your door"],
  ] as const;

  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="relative mt-4 overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-ink-2 via-black to-ink-2 md:mt-6">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative grid items-center gap-8 p-6 sm:p-10 md:grid-cols-2 md:p-14">
          <div className="fade-up">
            <span className="inline-block rounded-full border border-gold/50 bg-gold/10 px-4 py-1 text-xs uppercase tracking-[0.25em] text-gold">New season</span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">Style that <span className="gold-text">blooms</span> with you</h1>
            <p className="mt-4 max-w-md text-base text-muted sm:text-lg">Dresses, sleepwear, shoes and bags — delivered across Ethiopia, priced in Birr.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/products" className="btn-gold rounded-full px-8 py-3.5 text-center">Shop now</Link>
              <Link href="/products?sort=newest" className="btn-outline rounded-full px-8 py-3.5 text-center">New arrivals</Link>
            </div>
          </div>
          {heroImgs.length > 0 && (
            <div className="fade-up-2 relative mx-auto h-72 w-full max-w-sm sm:h-96 md:h-[26rem]">
              {heroImgs.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className={`absolute aspect-[3/4] w-[58%] rounded-2xl border border-gold/40 object-cover shadow-2xl ${i === 0 ? "left-0 top-6 -rotate-3" : "right-0 top-0 rotate-3"}`} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {trust.map(([icon, title, sub]) => (
          <div key={title} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-2/70 p-3 sm:p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold">{icon}</span>
            <div className="min-w-0"><p className="text-sm font-semibold leading-tight">{title}</p><p className="text-xs text-muted">{sub}</p></div>
          </div>
        ))}
      </section>

      {cats.length > 0 && (
        <section className="mt-14 md:mt-20">
          <h2 className="section-title mb-6">Shop by category</h2>
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-6 md:gap-4 md:overflow-visible md:px-0">
            {cats.map((c, i) => (
              <Link key={c.id} href={`/products?category=${c.slug}`} className="group relative aspect-[4/5] w-36 shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 transition hover:border-gold/60 md:aspect-square md:w-auto">
                {covers[i] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={covers[i]!.url} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />}
                <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/85 via-black/20 to-transparent p-3"><span className="font-display text-base font-semibold leading-tight">{c.name}</span></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Row title="Featured" href="/products" items={featured} />

      {promo && (
        <section className="mt-14 overflow-hidden rounded-3xl bg-gradient-to-r from-gold-dark via-gold to-gold-light p-6 text-ink sm:p-10 md:mt-20">
          <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em]">Welcome offer</p>
              <p className="mt-1 font-display text-2xl font-bold sm:text-3xl">{promo.type === "PERCENT" ? `${Number(promo.value)}% off` : `${formatETB(Number(promo.value))} off`} your order{promo.minOrderEtb ? ` over ${formatETB(Number(promo.minOrderEtb))}` : ""}</p>
            </div>
            <div className="flex items-center gap-3"><span className="rounded-xl border-2 border-dashed border-ink/60 px-4 py-2 font-mono text-lg font-bold tracking-widest">{promo.code}</span><Link href="/products" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-gold">Shop now</Link></div>
          </div>
        </section>
      )}

      <Row title="New arrivals" href="/products?sort=newest" items={fresh} />
      <Row title="Special offers" href="/products" items={offers} />
      <Row title="Popular right now" href="/products?sort=popular" items={popular} />
      <RecentlyViewed userId={user?.id} />

      {reviews.length > 0 && (
        <section className="mt-14 md:mt-20">
          <h2 className="section-title mb-6">What customers say</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-2xl border border-gold/20 bg-ink-2 p-5">
                <Stars avg={r.rating} />
                <blockquote className="mt-3 text-sm leading-relaxed text-muted">“{r.comment}”</blockquote>
                <figcaption className="mt-4 text-sm">— {r.user.fullName.split(" ")[0]}, on {r.product.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
