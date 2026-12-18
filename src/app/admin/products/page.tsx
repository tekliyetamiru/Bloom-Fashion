import Link from "next/link";
import type { Metadata } from "next";
import { deleteProduct, toggleProductActive } from "@/app/actions/catalog";
import { ActionButton } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Products" };
export const dynamic = "force-dynamic";

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const { q } = await searchParams;
  const items = await db.product.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {},
    orderBy: { createdAt: "desc" }, include: { category: { select: { name: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="gold-text text-3xl font-bold">Products <span className="text-base text-muted">({items.length})</span></h1>
        <div className="flex gap-2">
          <form><input name="q" defaultValue={q} placeholder="Search name or SKU" className="rounded-lg border border-white/10 bg-ink-2 px-3 py-2 text-sm" /></form>
          <Link href="/admin/products/new" className="btn-gold rounded-lg px-4 py-2 text-sm">+ Add product</Link>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="p-3">Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} className="border-t border-white/5">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.images[0] ? <img src={p.images[0].url} alt="" className="h-12 w-10 rounded object-cover" /> : <div className="h-12 w-10 rounded bg-black" />}
                    <div><p className="font-medium">{p.name}</p><p className="text-xs text-muted">{p.sku}{p.isFeatured && " · ★ Featured"}{p.isNewArrival && " · New"}</p></div>
                  </div>
                </td>
                <td>{p.category.name}</td>
                <td>{formatETB(p.discountEtb ?? p.priceEtb)}{p.discountEtb && <span className="block text-xs text-muted line-through">{formatETB(p.priceEtb)}</span>}</td>
                <td className={p.stock === 0 ? "text-red-400" : p.stock <= p.lowStockLevel ? "text-orange-400" : ""}>{p.stock}</td>
                <td>{p.isActive ? <span className="text-green-400">Visible</span> : <span className="text-muted">Hidden</span>}</td>
                <td className="space-x-2 whitespace-nowrap pr-3 text-right">
                  <Link href={`/admin/products/${p.id}`} className="rounded border border-gold/50 px-2.5 py-1 text-xs text-gold hover:bg-gold/10">Edit</Link>
                  <ActionButton action={toggleProductActive.bind(null, p.id)} label={p.isActive ? "Hide" : "Show"} />
                  <ActionButton action={deleteProduct.bind(null, p.id)} label="Delete" tone="red" confirmText={`Delete “${p.name}” permanently?`} />
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted">No products found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
