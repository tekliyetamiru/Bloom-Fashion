import Link from "next/link";
import { formatETB } from "@/lib/currency";
import { num, stockStatus, unitPriceOf } from "@/lib/pricing";
import { Stars } from "./Stars";
import { WishlistButton } from "./WishlistButton";

interface P {
  id: string; slug: string; name: string; shortDesc: string | null;
  priceEtb: { toString(): string }; discountEtb: { toString(): string } | null;
  stock: number; lowStockLevel: number; isNewArrival: boolean;
  images: { url: string }[]; category?: { name: string } | null;
}

export function ProductCard({ p, rating, wished }: { p: P; rating?: { avg: number; count: number }; wished: boolean }) {
  const price = unitPriceOf(p);
  const list = num(p.priceEtb);
  const onSale = price < list;
  const status = stockStatus(p);
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-white/10 bg-ink-2 transition duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-gold">
      <Link href={`/products/${p.slug}`} className="block" aria-label={p.name}>
        <div className="relative aspect-[3/4] overflow-hidden bg-black">
          {p.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.images[0].url} alt={p.name} loading="lazy" className={`h-full w-full object-cover transition duration-700 group-hover:scale-110 ${status === "out" ? "opacity-50 grayscale" : ""}`} />
          ) : <div className="flex h-full items-center justify-center text-muted">No image</div>}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute left-2 top-2 flex flex-col items-start gap-1 text-[11px] font-bold">
            {onSale && <span className="rounded-full bg-gold px-2.5 py-0.5 text-ink shadow">-{Math.round((1 - price / list) * 100)}%</span>}
            {p.isNewArrival && <span className="rounded-full bg-white px-2.5 py-0.5 text-ink shadow">NEW</span>}
            {status === "low" && <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-white shadow">Only {p.stock} left</span>}
            {status === "out" && <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-white shadow">Sold out</span>}
          </div>
        </div>
      </Link>
      <div className="absolute right-2 top-2"><WishlistButton productId={p.id} initial={wished} /></div>
      <div className="space-y-1.5 p-3 sm:p-4">
        {p.category?.name && <p className="text-[11px] uppercase tracking-widest text-muted">{p.category.name}</p>}
        <Link href={`/products/${p.slug}`} className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug hover:text-gold sm:text-[15px]">{p.name}</Link>
        {rating && rating.count > 0 ? <Stars avg={rating.avg} count={rating.count} /> : <span className="block h-4" />}
        <p className="flex flex-wrap items-baseline gap-x-2 font-bold text-gold">
          <span className="text-base sm:text-lg">{formatETB(price)}</span>
          {onSale && <span className="text-xs font-normal text-muted line-through">{formatETB(list)}</span>}
        </p>
      </div>
    </article>
  );
}
