import type { Prisma } from "@prisma/client";
import { cache } from "react";
import { db } from "./db";

export const PER_PAGE = 12;

export interface CatalogParams {
  q?: string; category?: string; min?: number; max?: number;
  avail?: "in" | "out" | ""; sort?: "newest" | "price_asc" | "price_desc" | "popular"; page?: number;
}

export const cardInclude = {
  images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
  category: { select: { name: true, slug: true } },
} satisfies Prisma.ProductInclude;

export async function listProducts(p: CatalogParams) {
  const and: Prisma.ProductWhereInput[] = [{ isActive: true }];
  if (p.q) and.push({ OR: [
    { name: { contains: p.q, mode: "insensitive" } },
    { shortDesc: { contains: p.q, mode: "insensitive" } },
    { description: { contains: p.q, mode: "insensitive" } },
  ] });
  if (p.category) and.push({ category: { slug: p.category } });
  if (p.avail === "in") and.push({ stock: { gt: 0 } });
  if (p.avail === "out") and.push({ stock: { lte: 0 } });
  // Price filter applies to the effective price (discount price when present).
  const range = (f: "priceEtb" | "discountEtb") => ({
    ...(p.min != null ? { gte: p.min } : {}),
    ...(p.max != null ? { lte: p.max } : {}),
  } as Prisma.DecimalFilter);
  if (p.min != null || p.max != null) and.push({ OR: [
    { discountEtb: null, priceEtb: range("priceEtb") },
    { discountEtb: { not: null }, AND: [{ discountEtb: range("discountEtb") }] },
  ] });

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    p.sort === "price_asc" ? [{ priceEtb: "asc" }] :
    p.sort === "price_desc" ? [{ priceEtb: "desc" }] :
    p.sort === "popular" ? [{ soldCount: "desc" }, { viewCount: "desc" }] :
    [{ createdAt: "desc" }];

  const page = Math.max(1, p.page ?? 1);
  const where = { AND: and };
  const [items, total] = await Promise.all([
    db.product.findMany({ where, orderBy, skip: (page - 1) * PER_PAGE, take: PER_PAGE, include: cardInclude }),
    db.product.count({ where }),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PER_PAGE)) };
}

export async function ratingsFor(ids: string[]) {
  if (!ids.length) return new Map<string, { avg: number; count: number }>();
  const rows = await db.review.groupBy({
    by: ["productId"], where: { productId: { in: ids }, isApproved: true }, _avg: { rating: true }, _count: { _all: true },
  });
  return new Map(rows.map((r) => [r.productId, { avg: r._avg.rating ?? 0, count: r._count._all }]));
}

export async function wishlistIds(userId?: string | null) {
  if (!userId) return new Set<string>();
  const rows = await db.wishlistItem.findMany({ where: { userId }, select: { productId: true } });
  return new Set(rows.map((r) => r.productId));
}

export const getSettings = cache(async () => {
  const rows = await db.siteSetting.findMany();
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, string>;
});

export const getCategories = cache(() => db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }));
