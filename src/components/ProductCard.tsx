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
    <div className="group overflow-hidden rounded-xl border border-gold/20 bg-ink-2 transition hover:border-gold/60">
      <Link href={`/products/${p.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-black">
          {p.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.images[0].url} alt={p.name} loading="lazy" className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${status === "out" ? "opacity-50" : ""}`} />
          ) : <div className="flex h-full items-center justify-center text-muted">No image</div>}
          <div className="absolute left-2 top-2 flex flex-col gap-1 text-[11px] font-semibold">
            {onSale && <span className="rounded bg-gold px-2 py-0.5 text-ink">-{Math.round((1 - price / list) * 100)}%</span>}
            {p.isNewArrival && <span className="rounded bg-white px-2 py-0.5 text-ink">NEW</span>}
            {status === "low" && <span className="rounded bg-orange-500 px-2 py-0.5 text-white">Only {p.stock} left</span>}
            {status === "out" && <span className="rounded bg-red-600 px-2 py-0.5 text-white">Sold out</span>}
          </div>
        </div>
      </Link>
      <div className="space-y-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/products/${p.slug}`} className="line-clamp-2 text-sm font-medium hover:text-gold">{p.name}</Link>
          <WishlistButton productId={p.id} initial={wished} />
        </div>
        {rating && rating.count > 0 && <Stars avg={rating.avg} count={rating.count} />}
        <p className="font-bold text-gold">
          {formatETB(price)} {onSale && <span className="ml-1 text-xs font-normal text-muted line-through">{formatETB(list)}</span>}
        </p>
      </div>
    </div>
  );
}
