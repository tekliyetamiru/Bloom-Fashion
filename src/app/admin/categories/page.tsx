import Link from "next/link";
import type { Metadata } from "next";
import { deleteCategory } from "@/app/actions/catalog";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { ActionButton } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Categories" };
export const dynamic = "force-dynamic";

export default async function AdminCategories({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin();
  const { edit } = await searchParams;
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  const editing = cats.find((c) => c.id === edit);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <h1 className="gold-text mb-5 text-3xl font-bold">Categories</h1>
        <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="p-3">Name</th><th>Products</th><th>Order</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c.id} className="border-t border-white/5">
                  <td className="p-3 font-medium">{c.name}<span className="block text-xs text-muted">/{c.slug}</span></td>
                  <td>{c._count.products}</td><td>{c.sortOrder}</td>
                  <td>{c.isActive ? <span className="text-green-400">Visible</span> : <span className="text-muted">Hidden</span>}</td>
                  <td className="space-x-2 whitespace-nowrap pr-3 text-right">
                    <Link href={`/admin/categories?edit=${c.id}`} className="rounded border border-gold/50 px-2.5 py-1 text-xs text-gold hover:bg-gold/10">Edit</Link>
                    <ActionButton action={deleteCategory.bind(null, c.id)} label="Delete" tone="red" confirmText={`Delete category “${c.name}”?`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div key={editing?.id ?? "new"}>
        <CategoryForm initial={editing ? { id: editing.id, name: editing.name, description: editing.description ?? "", imageUrl: editing.imageUrl ?? "", sortOrder: editing.sortOrder, isActive: editing.isActive } : undefined} />
        {editing && <Link href="/admin/categories" className="mt-3 inline-block text-sm text-gold">Cancel editing</Link>}
      </div>
    </div>
  );
}
