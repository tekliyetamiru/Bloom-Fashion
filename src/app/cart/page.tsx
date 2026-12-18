import type { Metadata } from "next";
import { CartView } from "@/components/CartView";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { num, priceCart } from "@/lib/pricing";

export const metadata: Metadata = { title: "Shopping cart" };
export const dynamic = "force-dynamic";

export default async function CartPage({ searchParams }: { searchParams: Promise<{ zone?: string }> }) {
  const user = await requireUser("/cart");
  const { zone } = await searchParams;
  const [cart, zones] = await Promise.all([priceCart(user.id, zone), db.deliveryZone.findMany({ where: { isActive: true }, orderBy: { feeEtb: "asc" } })]);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Shopping cart</h1>
      <CartView initial={cart} zones={zones.map((z) => ({ id: z.id, name: z.name, fee: num(z.feeEtb), days: z.estimatedDays }))} />
    </main>
  );
}
