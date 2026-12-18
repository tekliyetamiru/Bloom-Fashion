"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { NOT_ALLOWED, type Result, done, fail, fieldErrors, getAdmin, okImageUrl, slugify } from "@/lib/admin";
import { destroyFromCloudinary } from "@/lib/cloudinary";
import { db } from "@/lib/db";

const optNum = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().positive().optional());

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Enter a product name").max(120),
  categoryId: z.string().min(1, "Choose a category"),
  shortDesc: z.string().trim().max(200).default(""),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(5000),
  priceEtb: z.coerce.number().positive("Enter a price").max(10_000_000),
  discountEtb: optNum,
  sku: z.string().trim().min(2, "Enter a SKU").max(40),
  lowStockLevel: z.coerce.number().int().min(0).max(1000),
  initialStock: z.coerce.number().int().min(0).max(100000).default(0),
  sizes: z.array(z.string().trim().min(1).max(10)).max(15),
  specs: z.array(z.object({ key: z.string().trim().max(40), value: z.string().trim().max(120) })).max(20),
  isActive: z.boolean(), isFeatured: z.boolean(), isNewArrival: z.boolean(),
  images: z.array(z.object({ id: z.string().optional(), url: z.string().max(500).refine(okImageUrl, "Invalid image"), publicId: z.string().nullable().optional() })).max(8),
}).refine((d) => d.discountEtb == null || d.discountEtb < d.priceEtb, { message: "Discount price must be lower than the normal price", path: ["discountEtb"] });

async function uniqueSlug(base: string, ignoreId?: string) {
  let slug = base, n = 2;
  while (await db.product.findFirst({ where: { slug, ...(ignoreId ? { id: { not: ignoreId } } : {}) }, select: { id: true } })) slug = `${base}-${n++}`;
  return slug;
}

export async function saveProduct(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  let raw: unknown;
  try { raw = JSON.parse(String(fd.get("payload") ?? "")); } catch { return fail("Invalid form data."); }
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.", fieldErrors(parsed.error));
  const d = parsed.data;
  const specifications = d.specs.filter((s) => s.key && s.value).reduce<Record<string, string>>((a, s) => ({ ...a, [s.key]: s.value }), {});
  const sizes = [...new Set(d.sizes)];

  try {
    if (d.id) {
      const existing = await db.product.findUnique({ where: { id: d.id }, include: { images: true } });
      if (!existing) return fail("Product not found.");
      const keepIds = new Set(d.images.map((i) => i.id).filter(Boolean) as string[]);
      const removed = existing.images.filter((i) => !keepIds.has(i.id));
      await db.$transaction(async (tx) => {
        await tx.product.update({
          where: { id: d.id },
          data: {
            name: d.name, slug: existing.name === d.name ? existing.slug : await uniqueSlug(slugify(d.name), d.id),
            categoryId: d.categoryId, shortDesc: d.shortDesc, description: d.description, priceEtb: d.priceEtb,
            discountEtb: d.discountEtb ?? null, sku: d.sku, lowStockLevel: d.lowStockLevel, sizes, specifications,
            isActive: d.isActive, isFeatured: d.isFeatured, isNewArrival: d.isNewArrival,
          },
        });
        if (removed.length) await tx.productImage.deleteMany({ where: { id: { in: removed.map((r) => r.id) } } });
        for (const [i, img] of d.images.entries()) {
          if (img.id) await tx.productImage.update({ where: { id: img.id }, data: { sortOrder: i } });
          else await tx.productImage.create({ data: { productId: d.id!, url: img.url, publicId: img.publicId ?? null, alt: d.name, sortOrder: i } });
        }
      }, { maxWait: 15000, timeout: 45000 });
      await Promise.all(removed.map((r) => (r.publicId ? destroyFromCloudinary(r.publicId) : null)));
      await audit("product.update", { actorId: admin.id, entity: "Product", entityId: d.id, meta: { name: d.name } });
    } else {
      const created = await db.product.create({
        data: {
          name: d.name, slug: await uniqueSlug(slugify(d.name)), categoryId: d.categoryId, shortDesc: d.shortDesc, description: d.description,
          priceEtb: d.priceEtb, discountEtb: d.discountEtb, sku: d.sku, stock: d.initialStock, lowStockLevel: d.lowStockLevel, sizes, specifications,
          isActive: d.isActive, isFeatured: d.isFeatured, isNewArrival: d.isNewArrival,
          images: { create: d.images.map((img, i) => ({ url: img.url, publicId: img.publicId ?? null, alt: d.name, sortOrder: i })) },
        },
      });
      if (d.initialStock > 0) {
        await db.inventoryTransaction.create({ data: { productId: created.id, type: "STOCK_IN", quantity: d.initialStock, stockAfter: d.initialStock, reason: "Initial stock", createdById: admin.id } });
      }
      await audit("product.create", { actorId: admin.id, entity: "Product", entityId: created.id, meta: { name: d.name } });
    }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("That SKU is already used by another product.", { sku: ["SKU must be unique"] });
    console.error("saveProduct", e);
    return fail("Could not save the product.");
  }
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function toggleProductActive(id: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const p = await db.product.findUnique({ where: { id }, select: { isActive: true, name: true } });
  if (!p) return fail("Product not found.");
  await db.product.update({ where: { id }, data: { isActive: !p.isActive } });
  await audit("product.toggle_active", { actorId: admin.id, entity: "Product", entityId: id, meta: { isActive: !p.isActive } });
  return done(p.isActive ? "Product hidden from the shop." : "Product is now visible.");
}

export async function deleteProduct(id: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const p = await db.product.findUnique({ where: { id }, include: { images: true, _count: { select: { orderItems: true } } } });
  if (!p) return fail("Product not found.");
  if (p._count.orderItems > 0) return fail("This product appears in past orders, so it can't be deleted. Deactivate it instead.");
  await db.product.delete({ where: { id } });
  await Promise.all(p.images.map((i) => (i.publicId ? destroyFromCloudinary(i.publicId) : null)));
  await audit("product.delete", { actorId: admin.id, entity: "Product", entityId: id, meta: { name: p.name } });
  return done("Product deleted.");
}

// ---------------- categories ----------------
const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Enter a name").max(60),
  description: z.string().trim().max(300).default(""),
  imageUrl: z.string().max(500).default("").refine((u) => u === "" || okImageUrl(u), "Invalid image"),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean(),
});

export async function saveCategory(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const parsed = categorySchema.safeParse({
    id: fd.get("id") || undefined, name: fd.get("name"), description: fd.get("description") ?? "", imageUrl: fd.get("imageUrl") ?? "",
    sortOrder: fd.get("sortOrder") || 0, isActive: fd.get("isActive") === "on",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form.", fieldErrors(parsed.error));
  const d = parsed.data;
  try {
    if (d.id) {
      await db.category.update({ where: { id: d.id }, data: { name: d.name, description: d.description || null, imageUrl: d.imageUrl || null, sortOrder: d.sortOrder, isActive: d.isActive } });
    } else {
      let slug = slugify(d.name), n = 2;
      while (await db.category.findUnique({ where: { slug } })) slug = `${slugify(d.name)}-${n++}`;
      await db.category.create({ data: { name: d.name, slug, description: d.description || null, imageUrl: d.imageUrl || null, sortOrder: d.sortOrder, isActive: d.isActive } });
    }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("A category with this name already exists.");
    return fail("Could not save the category.");
  }
  await audit(d.id ? "category.update" : "category.create", { actorId: admin.id, entity: "Category", entityId: d.id, meta: { name: d.name } });
  revalidatePath("/admin/categories");
  redirect("/admin/categories");
}

export async function deleteCategory(id: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const n = await db.product.count({ where: { categoryId: id } });
  if (n > 0) return fail(`This category still has ${n} product(s). Move them to another category first.`);
  await db.category.delete({ where: { id } }).catch(() => null);
  await audit("category.delete", { actorId: admin.id, entity: "Category", entityId: id });
  return done("Category deleted.");
}

// ---------------- inventory ----------------
const stockSchema = z.object({
  productId: z.string().min(1),
  type: z.enum(["STOCK_IN", "STOCK_OUT", "ADJUSTMENT"]),
  quantity: z.coerce.number().int().min(0, "Quantity can't be negative").max(100000),
  reason: z.string().trim().max(200).default(""),
});

export async function adjustStock(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const parsed = stockSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form.");
  const { productId, type, quantity, reason } = parsed.data;
  if (type !== "ADJUSTMENT" && quantity === 0) return fail("Enter a quantity greater than 0.");
  try {
    const out = await db.$transaction(async (tx) => {
      const p = await tx.product.findUnique({ where: { id: productId }, select: { stock: true, name: true, lowStockLevel: true } });
      if (!p) throw new Error("NOT_FOUND");
      const next = type === "STOCK_IN" ? p.stock + quantity : type === "STOCK_OUT" ? p.stock - quantity : quantity;
      if (next < 0) throw new Error("NEGATIVE");
      await tx.product.update({ where: { id: productId }, data: { stock: next } });
      await tx.inventoryTransaction.create({ data: { productId, type, quantity: next - p.stock, stockAfter: next, reason: reason || null, createdById: admin.id } });
      return { name: p.name, next, low: next <= p.lowStockLevel };
    }, { maxWait: 15000, timeout: 45000 });
    if (out.low) {
      const admins = await db.user.findMany({ where: { role: { name: { in: ["ADMIN", "SUPER_ADMIN"] } }, isActive: true }, select: { id: true } });
      await db.notification.createMany({ data: admins.map((a) => ({ userId: a.id, type: "STOCK", title: out.next === 0 ? "Out of stock" : "Low stock", body: `${out.name} has ${out.next} left.`, link: "/admin/inventory" })) });
    }
    await audit("inventory.adjust", { actorId: admin.id, entity: "Product", entityId: productId, meta: { type, quantity, reason } });
    return done(`Stock updated. ${out.name}: ${out.next} in stock.`);
  } catch (e) {
    if (e instanceof Error && e.message === "NEGATIVE") return fail("That would make stock negative.");
    if (e instanceof Error && e.message === "NOT_FOUND") return fail("Product not found.");
    console.error("adjustStock", e);
    return fail("Could not update stock.");
  }
}
