"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { IconClose, IconMenu } from "./Icons";
import { SignOutLink } from "./SignOutLink";

interface Props { siteName: string; categories: { name: string; slug: string }[]; user: { name: string; isAdmin: boolean } | null }

export function MobileMenu({ siteName, categories, user }: Props) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const item = "block rounded-lg px-3 py-3 text-base hover:bg-gold/10 active:bg-gold/20";
  return (
    <div className="md:hidden">
      <button onClick={() => setOpen(true)} aria-label="Open menu" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/5"><IconMenu /></button>
      {open && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col overflow-y-auto border-r border-gold/30 bg-ink-2 p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="gold-text font-display text-2xl font-bold">{siteName}</span>
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/5"><IconClose /></button>
            </div>
            {user ? <p className="mb-3 rounded-lg bg-gold/10 px-3 py-2 text-sm text-gold">Hello, {user.name.split(" ")[0]} 👋</p> : (
              <div className="mb-3 grid grid-cols-2 gap-2">
                <Link href="/login" className="btn-outline rounded-lg py-2.5 text-center text-sm">Sign in</Link>
                <Link href="/register" className="btn-gold rounded-lg py-2.5 text-center text-sm">Register</Link>
              </div>
            )}
            <nav className="space-y-0.5">
              <Link href="/" className={item}>Home</Link>
              <Link href="/products" className={item}>All products</Link>
              <Link href="/products?sort=newest" className={item}>New arrivals</Link>
            </nav>
            {categories.length > 0 && (
              <>
                <p className="mb-1 mt-4 px-3 text-xs uppercase tracking-widest text-muted">Categories</p>
                <nav className="space-y-0.5">{categories.map((c) => <Link key={c.slug} href={`/products?category=${c.slug}`} className={item}>{c.name}</Link>)}</nav>
              </>
            )}
            <p className="mb-1 mt-4 px-3 text-xs uppercase tracking-widest text-muted">My shopping</p>
            <nav className="space-y-0.5">
              <Link href="/wishlist" className={item}>Wishlist</Link>
              <Link href="/orders" className={item}>My orders</Link>
              {user?.isAdmin && <Link href="/admin" className={`${item} text-gold`}>Admin panel</Link>}
            </nav>
            <p className="mb-1 mt-4 px-3 text-xs uppercase tracking-widest text-muted">Help</p>
            <nav className="space-y-0.5">
              <Link href="/contact" className={item}>Contact us</Link>
              <Link href="/faq" className={item}>FAQ</Link>
              <Link href="/about" className={item}>About</Link>
            </nav>
            {user && <div className="mt-4 border-t border-white/10 pt-3"><SignOutLink /></div>}
          </aside>
        </div>
      )}
    </div>
  );
}
