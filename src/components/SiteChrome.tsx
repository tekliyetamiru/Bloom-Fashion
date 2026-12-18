import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/catalog";
import { getSessionUser } from "@/lib/session";
import { isAdminRole } from "@/lib/auth";
import { SignOutLink } from "./SignOutLink";

export async function Header() {
  const [user, s] = await Promise.all([getSessionUser(), getSettings()]);
  const cartCount = user ? (await db.cartItem.aggregate({ where: { cart: { userId: user.id } }, _sum: { quantity: true } }))._sum.quantity ?? 0 : 0;
  const link = "hover:text-gold transition";
  return (
    <header className="sticky top-0 z-40 border-b border-gold/20 bg-ink/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="gold-text text-2xl font-bold">{s.siteName ?? "Shop"}</Link>
        <nav className="hidden gap-5 text-sm md:flex">
          <Link href="/products" className={link}>Shop</Link>
          <Link href="/products?sort=newest" className={link}>New</Link>
          <Link href="/contact" className={link}>Contact</Link>
        </nav>
        <form action="/products" className="order-last flex w-full flex-1 md:order-none md:w-auto">
          <input name="q" placeholder="Search products…" className="w-full rounded-l-lg border border-white/10 bg-ink-2 px-3 py-2 text-sm outline-none focus:border-gold" />
          <button className="btn-gold rounded-r-lg px-4 text-sm">Search</button>
        </form>
        <div className="ml-auto flex items-center gap-4 text-sm">
          <Link href="/wishlist" className={link} aria-label="Wishlist">♡</Link>
          <Link href="/cart" className={`${link} relative`} aria-label="Cart">
            🛒{cartCount > 0 && <span className="absolute -right-3 -top-2 rounded-full bg-gold px-1.5 text-[10px] font-bold text-ink">{cartCount}</span>}
          </Link>
          {user ? (
            <details className="relative">
              <summary className="cursor-pointer list-none text-gold">{user.fullName.split(" ")[0]} ▾</summary>
              <div className="absolute right-0 mt-2 w-44 space-y-1 rounded-lg border border-gold/30 bg-ink-2 p-2 text-sm shadow-xl">
                <Link href="/account" className="block rounded px-2 py-1 hover:bg-gold/10">My account</Link>
                <Link href="/orders" className="block rounded px-2 py-1 hover:bg-gold/10">My orders</Link>
                {isAdminRole(user.role.name) && <Link href="/admin" className="block rounded px-2 py-1 text-gold hover:bg-gold/10">Admin</Link>}
                <hr className="my-1 border-white/10" />
                <SignOutLink />
              </div>
            </details>
          ) : (
            <>
              <Link href="/login" className={link}>Sign in</Link>
              <Link href="/register" className="btn-gold rounded-lg px-3 py-1">Register</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export async function Footer() {
  const s = await getSettings();
  return (
    <>
      <footer className="mt-20 border-t border-gold/20 bg-ink-2">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div>
            <p className="gold-text text-xl font-bold">{s.siteName}</p>
            <p className="mt-2 text-sm text-muted">{s.siteDescription}</p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-gold">Shop</p>
            <Link href="/products" className="block text-muted hover:text-white">All products</Link>
            <Link href="/products?sort=newest" className="block text-muted hover:text-white">New arrivals</Link>
            <Link href="/wishlist" className="block text-muted hover:text-white">Wishlist</Link>
            <Link href="/orders" className="block text-muted hover:text-white">Track my order</Link>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-gold">Support</p>
            <Link href="/contact" className="block text-muted hover:text-white">Contact us</Link>
            <Link href="/about" className="block text-muted hover:text-white">About us</Link>
            <Link href="/faq" className="block text-muted hover:text-white">FAQ</Link>
            {s.telegramLink && <a href={s.telegramLink} target="_blank" rel="noopener noreferrer" className="block text-muted hover:text-white">Telegram support</a>}
            {s.contactPhone && <p className="text-muted">{s.contactPhone}</p>}
            {(["facebook", "instagram", "tiktok"] as const).map((k) => s[`${k}Link`] ? (
              <a key={k} href={s[`${k}Link`]} target="_blank" rel="noopener noreferrer" className="block capitalize text-muted hover:text-white">{k}</a>
            ) : null)}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t border-white/5 py-4 text-xs text-muted"><span>© {new Date().getFullYear()} {s.siteName}. All prices in Ethiopian Birr (ETB).</span><Link href="/terms" className="hover:text-white">Terms</Link><Link href="/privacy" className="hover:text-white">Privacy</Link></div>
      </footer>
      {s.telegramLink && (
        <a href={s.telegramLink} target="_blank" rel="noopener noreferrer"
          className="btn-gold fixed bottom-5 right-5 z-50 rounded-full px-5 py-3 text-sm shadow-lg">💬 Telegram support</a>
      )}
    </>
  );
}
