import Link from "next/link";

export function Pagination({ page, pages, params }: { page: number; pages: number; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("page", String(n));
    return `/products?${sp}`;
  };
  const cls = (active: boolean) => `rounded-lg border px-3 py-1.5 text-sm ${active ? "border-gold bg-gold text-ink" : "border-gold/30 hover:bg-gold/10"}`;
  return (
    <nav className="mt-8 flex flex-wrap justify-center gap-2">
      {page > 1 && <Link href={href(page - 1)} className={cls(false)}>← Prev</Link>}
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => <Link key={n} href={href(n)} className={cls(n === page)}>{n}</Link>)}
      {page < pages && <Link href={href(page + 1)} className={cls(false)}>Next →</Link>}
    </nav>
  );
}
