"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBag, IconGrid, IconHeart, IconHome, IconUser } from "./Icons";

/** App-style bottom navigation for phones. Hidden on desktop, in the admin area and during checkout. */
export function MobileTabsView({ cartCount, signedIn }: { cartCount: number; signedIn: boolean }) {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/checkout")) return null;
  const tabs = [
    { href: "/", label: "Home", icon: <IconHome />, active: path === "/" },
    { href: "/products", label: "Shop", icon: <IconGrid />, active: path.startsWith("/products") },
    { href: "/wishlist", label: "Wishlist", icon: <IconHeart />, active: path.startsWith("/wishlist") },
    { href: "/cart", label: "Cart", icon: <IconBag />, active: path.startsWith("/cart"), badge: cartCount },
    { href: signedIn ? "/account" : "/login", label: signedIn ? "Account" : "Sign in", icon: <IconUser />, active: path.startsWith("/account") || path.startsWith("/login") },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/25 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Main">
      <ul className="mx-auto flex max-w-md">
        {tabs.map((t) => (
          <li key={t.label} className="flex-1">
            <Link href={t.href} className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] ${t.active ? "text-gold" : "text-muted"}`}>
              <span className="relative">{t.icon}{!!t.badge && <span className="absolute -right-2.5 -top-1.5 rounded-full bg-gold px-1.5 text-[10px] font-bold text-ink">{t.badge}</span>}</span>
              {t.label}
              {t.active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-gold" />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
