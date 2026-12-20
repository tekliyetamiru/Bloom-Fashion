import Link from "next/link";
import { cache } from "react";
import { db } from "@/lib/db";
import { getCategories, getSettings } from "@/lib/catalog";
import { getSessionUser } from "@/lib/session";
import { isAdminRole } from "@/lib/auth";
import { IconBag, IconChat, IconHeart, IconSearch, IconUser } from "./Icons";
import { MobileMenu } from "./MobileMenu";
import { MobileTabsView } from "./MobileTabs";
import { SignOutLink } from "./SignOutLink";

const getCartCount = cache(async (userId?: string) =>
  userId ? ((await db.cartItem.aggregate({ where: { cart: { userId } }, _sum: { quantity: true } }))._sum.quantity ?? 0) : 0);

const iconBtn = "relative flex h-11 w-11 items-center justify-center rounded-full text-white/90 transition hover:bg-gold/10 hover:text-gold";

export async function Header() {
  const [user, s, cats] = await Promise.all([getSessionUser(), getSettings(), getCategories()]);
  const cartCount = await getCartCount(user?.id);
  const name = s.siteName ?? "Shop";
  const nav = "text-sm text-white/80 transition hover:text-gold";
  return (
    <header className="sticky top-0 z-40 border-b border-gold/20 bg-ink/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 md:gap-6 md:py-3">
        <MobileMenu siteName={name} categories={cats.map((c) => ({ name: c.name, slug: c.slug }))} user={user ? { name: user.fullName, isAdmin: isAdminRole(user.role.name) } : null} />
        <Link href="/" className="gold-text font-display text-2xl font-bold tracking-tight md:text-3xl">{name}</Link>
        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/products" className={nav}>Shop</Link>
          <Link href="/products?sort=newest" className={nav}>New arrivals</Link>
          <Link href="/products?sort=popular" className={nav}>Popular</Link>
          <Link href="/contact" className={nav}>Contact</Link>
        </nav>
        <form action="/products" className="relative mx-auto hidden max-w-sm flex-1 md:block">
          <input name="q" placeholder="Search products…" className="w-full rounded-full border border-white/10 bg-ink-2 py-2 pl-4 pr-11 text-sm outline-none transition focus:border-gold" />
          <button aria-label="Search" className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gold hover:bg-gold/10"><IconSearch className="h-4 w-4" /></button>
        </form>
        <div className="ml-auto flex items-center md:ml-0">
          <Link href="/wishlist" className={`${iconBtn} hidden md:flex`} aria-label="Wishlist"><IconHeart /></Link>
          <Link href="/cart" className={iconBtn} aria-label={`Cart, ${cartCount} items`}>
            <IconBag />{cartCount > 0 && <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">{cartCount}</span>}
          </Link>
          {user ? (
            <details className="relative hidden md:block">
              <summary className={`${iconBtn} cursor-pointer list-none`} aria-label="Account menu"><IconUser /></summary>
              <div className="absolute right-0 mt-2 w-56 space-y-0.5 rounded-xl border border-gold/30 bg-ink-2 p-2 text-sm shadow-2xl">
                <p className="truncate px-2 py-1.5 text-xs text-muted">{user.email}</p>
                <Link href="/account" className="block rounded-lg px-2 py-2 hover:bg-gold/10">My account</Link>
                <Link href="/orders" className="block rounded-lg px-2 py-2 hover:bg-gold/10">My orders</Link>
                <Link href="/payments" className="block rounded-lg px-2 py-2 hover:bg-gold/10">Payment history</Link>
                {isAdminRole(user.role.name) && <Link href="/admin" className="block rounded-lg px-2 py-2 text-gold hover:bg-gold/10">Admin panel</Link>}
                <hr className="my-1 border-white/10" />
                <SignOutLink />
              </div>
            </details>
          ) : (
            <div className="ml-2 hidden items-center gap-2 md:flex">
              <Link href="/login" className="btn-outline rounded-full px-4 py-1.5 text-sm">Sign in</Link>
              <Link href="/register" className="btn-gold rounded-full px-4 py-1.5 text-sm">Register</Link>
            </div>
          )}
        </div>
      </div>
      <form action="/products" className="px-4 pb-2.5 md:hidden">
        <div className="relative">
          <IconSearch className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input name="q" placeholder="Search dresses, shoes, bags…" className="w-full rounded-full border border-white/10 bg-ink-2 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gold" />
        </div>
      </form>
    </header>
  );
}

export async function MobileTabs() {
  const user = await getSessionUser();
  return <MobileTabsView cartCount={await getCartCount(user?.id)} signedIn={!!user} />;
}

export async function Footer() {
  const s = await getSettings();
  const link = "block text-muted transition hover:text-gold";
  const socials = (["facebook", "instagram", "tiktok"] as const).filter((k) => s[`${k}Link`]);
  return (
    <>
      <footer className="mt-20 border-t border-gold/25 bg-gradient-to-b from-ink-2 to-black">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <p className="gold-text font-display text-3xl font-bold">{s.siteName}</p>
            <p className="mt-3 max-w-xs text-sm text-muted">{s.siteDescription}</p>
            {s.telegramLink && <a href={s.telegramLink} target="_blank" rel="noopener noreferrer" className="btn-gold mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"><IconChat className="h-4 w-4" /> Chat on Telegram</a>}
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-semibold text-white">Shop</p>
            <Link href="/products" className={link}>All products</Link>
            <Link href="/products?sort=newest" className={link}>New arrivals</Link>
            <Link href="/products?sort=popular" className={link}>Popular</Link>
            <Link href="/wishlist" className={link}>Wishlist</Link>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-semibold text-white">Help</p>
            <Link href="/orders" className={link}>Track my order</Link>
            <Link href="/faq" className={link}>FAQ</Link>
            <Link href="/contact" className={link}>Contact us</Link>
            <Link href="/about" className={link}>About us</Link>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-semibold text-white">Get in touch</p>
            {s.contactPhone && <a href={`tel:${s.contactPhone}`} className={link}>{s.contactPhone}</a>}
            {s.contactEmail && <a href={`mailto:${s.contactEmail}`} className={link}>{s.contactEmail}</a>}
            {socials.map((k) => <a key={k} href={s[`${k}Link`]} target="_blank" rel="noopener noreferrer" className={`${link} capitalize`}>{k}</a>)}
            <p className="pt-2 text-xs text-muted">🔒 Secure payments by Chapa</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t border-white/5 px-4 py-4 text-xs text-muted">
          <span>© {new Date().getFullYear()} {s.siteName}. Prices in Ethiopian Birr (ETB).</span>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
        </div>
      </footer>
      {s.telegramLink && (
        <a href={s.telegramLink} target="_blank" rel="noopener noreferrer" aria-label="Telegram support"
          className="btn-gold fixed bottom-20 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full shadow-gold md:bottom-6 md:right-6 md:h-auto md:w-auto md:gap-2 md:px-5 md:py-3 md:text-sm">
          <IconChat className="h-5 w-5" /><span className="hidden md:inline">Telegram support</span>
        </a>
      )}
    </>
  );
}
