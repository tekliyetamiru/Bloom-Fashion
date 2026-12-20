import Link from "next/link";
import type { Metadata } from "next";
import { Pagination } from "@/components/Pagination";
import { ProductCard } from "@/components/ProductCard";
import { type CatalogParams, getCategories, listProducts, ratingsFor, wishlistIds } from "@/lib/catalog";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Shop" };
export const dynamic = "force-dynamic";

type SP = Record<string, string | undefined>;
const numOrUndef = (v?: string) => (v && !isNaN(Number(v)) && Number(v) >= 0 ? Number(v) : undefined);

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sort = (["newest", "price_asc", "price_desc", "popular"] as const).find((s) => s === sp.sort) ?? "newest";
  const avail = sp.avail === "in" || sp.avail === "out" ? sp.avail : "";
  const params: CatalogParams = {
    q: sp.q?.trim().slice(0, 80) || undefined, category: sp.category || undefined,
    min: numOrUndef(sp.min), max: numOrUndef(sp.max), avail, sort, page: Math.max(1, parseInt(sp.page ?? "1") || 1),
  };
  const [user, cats, result] = await Promise.all([getSessionUser(), getCategories(), listProducts(params)]);
  const [wished, ratings] = await Promise.all([wishlistIds(user?.id), ratingsFor(result.items.map((p) => p.id))]);
  const field = "rounded-lg border border-white/10 bg-ink px-3 py-2 text-sm outline-none focus:border-gold";
  const keep = { q: sp.q, category: sp.category, min: sp.min, max: sp.max, avail: sp.avail, sort: sp.sort };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold">{sp.q ? <>Results for “<span className="text-gold">{params.q}</span>”</> : "All products"}</h1>
      <p className="mt-1 text-sm text-muted">{result.total} product{result.total === 1 ? "" : "s"}</p>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        <Link href="/products" className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm ${!sp.category ? "border-gold bg-gold text-ink" : "border-gold/30 hover:bg-gold/10"}`}>All</Link>
        {cats.map((c) => (
          <Link key={c.id} href={`/products?category=${c.slug}`} className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm ${sp.category === c.slug ? "border-gold bg-gold text-ink" : "border-gold/30 hover:bg-gold/10"}`}>{c.name}</Link>
        ))}
      </div>

      <form className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-gold/20 bg-ink-2 p-4 lg:grid-cols-6">
        <input name="q" defaultValue={sp.q} placeholder="Search…" className={`${field} col-span-2`} />
        {sp.category && <input type="hidden" name="category" value={sp.category} />}
        <input name="min" type="number" min="0" defaultValue={sp.min} placeholder="Min ETB" className={field} />
        <input name="max" type="number" min="0" defaultValue={sp.max} placeholder="Max ETB" className={field} />
        <select name="avail" defaultValue={avail} className={field}>
          <option value="">Any availability</option><option value="in">In stock</option><option value="out">Sold out</option>
        </select>
        <select name="sort" defaultValue={sort} className={field}>
          <option value="newest">Newest</option><option value="popular">Most popular</option>
          <option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
        </select>
        <button className="btn-gold col-span-2 rounded-lg py-2.5 lg:col-span-6">Apply filters</button>
      </form>

      {result.items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-gold/20 bg-ink-2 p-12 text-center">
          <p className="text-4xl">🔍</p>
          <p className="mt-3 font-semibold">No products match your search</p>
          <Link href="/products" className="mt-4 inline-block text-gold underline">Clear filters</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {result.items.map((p) => <ProductCard key={p.id} p={p} rating={ratings.get(p.id)} wished={wished.has(p.id)} />)}
        </div>
      )}
      <Pagination page={result.page} pages={result.pages} params={keep} />
    </main>
  );
}
