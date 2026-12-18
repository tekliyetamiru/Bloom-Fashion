import Link from "next/link";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewProduct() {
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
  return (
    <div>
      <Link href="/admin/products" className="text-sm text-gold">← Products</Link>
      <h1 className="gold-text mb-5 mt-1 text-3xl font-bold">Add product</h1>
      {categories.length === 0 ? <p className="text-muted">Create a category first.</p> : (
        <ProductForm categories={categories} initial={{ name: "", categoryId: "", shortDesc: "", description: "", priceEtb: "", discountEtb: "", sku: "", lowStockLevel: "5", stock: 0, sizes: "", specs: [{ key: "", value: "" }], isActive: true, isFeatured: false, isNewArrival: true, images: [] }} />
      )}
    </div>
  );
}
