import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { availableModes } from "@/lib/payments";
import { num, priceCart } from "@/lib/pricing";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ zone?: string }> }) {
  const user = await requireUser("/checkout");
  const { zone } = await searchParams;
  const [cart, zones, addr, modes] = await Promise.all([
    priceCart(user.id, zone),
    db.deliveryZone.findMany({ where: { isActive: true }, orderBy: { feeEtb: "asc" } }),
    db.address.findFirst({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }),
    availableModes(),
  ]);
  if (cart.lines.length === 0) redirect("/cart");
  if (cart.issues.length) redirect("/cart");
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">Checkout</h1>
      <CheckoutForm
        modes={modes}
        cart={cart}
        zones={zones.map((z) => ({ id: z.id, name: z.name, fee: num(z.feeEtb), days: z.estimatedDays }))}
        defaults={{ fullName: addr?.fullName ?? user.fullName, phone: addr?.phone ?? user.phone ?? "", address: addr?.street ?? "" }}
      />
    </main>
  );
}
