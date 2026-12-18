import Link from "next/link";
import type { Metadata } from "next";
import { adjustStock } from "@/app/actions/catalog";
import { ActionForm, inputCls } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Inventory" };
export const dynamic = "force-dynamic";

export default async function AdminInventory({ searchParams }: { searchParams: Promise<{ filter?: string; history?: string }> }) {
  await requireAdmin();
  const { filter, history } = await searchParams;
  const all = await db.product.findMany({ orderBy: { stock: "asc" }, select: { id: true, name: true, sku: true, stock: true, lowStockLevel: true, isActive: true } });
  const rows = all.filter((p) => (filter === "low" ? p.stock > 0 && p.stock <= p.lowStockLevel : filter === "out" ? p.stock === 0 : true));
  const hist = history ? await db.inventoryTransaction.findMany({ where: { productId: history }, orderBy: { createdAt: "desc" }, take: 50, include: { createdBy: { select: { fullName: true } } } }) : [];
  const histProduct = all.find((p) => p.id === history);
  const tab = (f: string | undefined, label: string) => <Link href={f ? `/admin/inventory?filter=${f}` : "/admin/inventory"} className={`rounded-full border px-4 py-1.5 text-sm ${filter === f ? "border-gold bg-gold text-ink" : "border-gold/30"}`}>{label}</Link>;
  return (
    <div>
      <h1 className="gold-text mb-4 text-3xl font-bold">Inventory</h1>
      <div className="mb-5 flex flex-wrap gap-2">{tab(undefined, `All (${all.length})`)}{tab("low", `Low stock (${all.filter((p) => p.stock > 0 && p.stock <= p.lowStockLevel).length})`)}{tab("out", `Out of stock (${all.filter((p) => p.stock === 0).length})`)}</div>
      <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="p-3">Product</th><th>Stock</th><th>Adjust stock</th><th></th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-white/5 align-top">
                <td className="p-3"><p className="font-medium">{p.name}</p><p className="text-xs text-muted">{p.sku}{!p.isActive && " · hidden"}</p></td>
                <td className={`text-lg font-bold ${p.stock === 0 ? "text-red-400" : p.stock <= p.lowStockLevel ? "text-orange-400" : "text-green-400"}`}>{p.stock}</td>
                <td className="py-2">
                  <ActionForm action={adjustStock} submit="Apply" inline className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="productId" value={p.id} />
                    <select name="type" className={`${inputCls} !w-36`}><option value="STOCK_IN">Add stock (+)</option><option value="STOCK_OUT">Remove (−)</option><option value="ADJUSTMENT">Set total to</option></select>
                    <input name="quantity" type="number" min="0" required placeholder="Qty" className={`${inputCls} !w-20`} />
                    <input name="reason" placeholder="Reason (optional)" className={`${inputCls} !w-44`} />
                  </ActionForm>
                </td>
                <td className="pr-3"><Link href={`/admin/inventory?history=${p.id}${filter ? `&filter=${filter}` : ""}`} className="text-xs text-gold underline">History</Link></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-muted">Nothing here.</td></tr>}
          </tbody>
        </table>
      </div>
      {history && (
        <section className="mt-8 rounded-xl border border-gold/20 bg-ink-2 p-5">
          <div className="mb-3 flex justify-between"><h2 className="font-semibold">Stock history — {histProduct?.name}</h2><Link href="/admin/inventory" className="text-sm text-gold">Close</Link></div>
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="py-2">Date</th><th>Type</th><th>Change</th><th>Stock after</th><th>By / reason</th></tr></thead>
            <tbody>
              {hist.map((h) => (
                <tr key={h.id} className="border-t border-white/5">
                  <td className="py-2">{h.createdAt.toLocaleString("en-GB")}</td><td>{h.type}</td>
                  <td className={h.quantity < 0 ? "text-red-400" : "text-green-400"}>{h.quantity > 0 ? "+" : ""}{h.quantity}</td><td>{h.stockAfter}</td>
                  <td className="text-xs text-muted">{h.createdBy?.fullName ?? "system"}{h.reason && ` — ${h.reason}`}</td>
                </tr>
              ))}
              {hist.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted">No history yet.</td></tr>}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
