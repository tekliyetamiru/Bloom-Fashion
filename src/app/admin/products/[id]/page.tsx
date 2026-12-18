import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [p, categories] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!p) notFound();
  const specs = p.specifications && typeof p.specifications === "object" && !Array.isArray(p.specifications)
    ? Object.entries(p.specifications as Record<string, unknown>).map(([key, value]) => ({ key, value: String(value) })) : [];
  return (
    <div>
      <Link href="/admin/products" className="text-sm text-gold">← Products</Link>
      <h1 className="gold-text mb-5 mt-1 text-3xl font-bold">Edit product</h1>
      <ProductForm categories={categories} initial={{
        id: p.id, name: p.name, categoryId: p.categoryId, shortDesc: p.shortDesc ?? "", description: p.description,
        priceEtb: String(p.priceEtb), discountEtb: p.discountEtb ? String(p.discountEtb) : "", sku: p.sku, lowStockLevel: String(p.lowStockLevel),
        stock: p.stock, sizes: p.sizes.join(", "), specs: specs.length ? specs : [{ key: "", value: "" }],
        isActive: p.isActive, isFeatured: p.isFeatured, isNewArrival: p.isNewArrival,
        images: p.images.map((i) => ({ id: i.id, url: i.url, publicId: i.publicId })),
      }} />
    </div>
  );
}
