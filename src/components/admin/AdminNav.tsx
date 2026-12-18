"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin", "Dashboard"], ["/admin/orders", "Orders"], ["/admin/products", "Products"], ["/admin/categories", "Categories"],
  ["/admin/inventory", "Inventory"], ["/admin/payments", "Payments"], ["/admin/reports", "Reports"], ["/admin/delivery", "Delivery"], ["/admin/customers", "Customers"],
  ["/admin/coupons", "Coupons"], ["/admin/reviews", "Reviews"], ["/admin/settings", "Settings"], ["/admin/audit", "Audit log"],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-gold/20 bg-ink-2 px-3 py-2 text-sm md:sticky md:top-[60px] md:z-30">
      {LINKS.map(([href, label]) => {
        const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
        return <Link key={href} href={href} className={`whitespace-nowrap rounded-lg px-3 py-1.5 ${active ? "bg-gold text-ink font-semibold" : "text-muted hover:bg-gold/10 hover:text-white"}`}>{label}</Link>;
      })}
    </nav>
  );
}
