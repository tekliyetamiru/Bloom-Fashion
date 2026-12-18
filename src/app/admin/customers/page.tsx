import Link from "next/link";
import type { Metadata } from "next";
import { toggleUserActive } from "@/app/actions/people";
import { ActionButton } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Customers" };
export const dynamic = "force-dynamic";

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const me = await requireAdmin();
  const { q, role } = await searchParams;
  const users = await db.user.findMany({
    where: {
      ...(role === "staff" ? { role: { name: { in: ["ADMIN", "SUPER_ADMIN"] } } } : role === "customers" ? { role: { name: "CUSTOMER" } } : {}),
      ...(q ? { OR: [{ fullName: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {}),
    },
    orderBy: { createdAt: "desc" }, take: 200, include: { role: true, _count: { select: { orders: true } } },
  });
  const field = "rounded-lg border border-white/10 bg-ink-2 px-3 py-2 text-sm";
  return (
    <div>
      <h1 className="gold-text mb-4 text-3xl font-bold">Customers</h1>
      <form className="mb-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Name, email or phone" className={`${field} w-64`} />
        <select name="role" defaultValue={role ?? ""} className={field}><option value="">Everyone</option><option value="customers">Customers</option><option value="staff">Staff</option></select>
        <button className="btn-gold rounded-lg px-4 text-sm">Search</button>
      </form>
      <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="p-3">Name</th><th>Phone</th><th>Orders</th><th>Joined</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-white/5">
                <td className="p-3"><Link href={`/admin/customers/${u.id}`} className="font-medium text-gold">{u.fullName}</Link>{u.role.name !== "CUSTOMER" && <span className="ml-2 rounded bg-gold/20 px-1.5 text-[10px] text-gold">{u.role.name}</span>}<p className="text-xs text-muted">{u.email}{u.emailVerifiedAt ? " ✓" : ""}</p></td>
                <td>{u.phone ?? "—"}</td><td>{u._count.orders}</td><td>{u.createdAt.toLocaleDateString("en-GB")}</td>
                <td>{u.isActive ? <span className="text-green-400">Active</span> : <span className="text-red-400">Deactivated</span>}</td>
                <td className="pr-3 text-right">{u.id !== me.id && <ActionButton action={toggleUserActive.bind(null, u.id)} label={u.isActive ? "Deactivate" : "Reactivate"} tone={u.isActive ? "red" : "green"} confirmText={u.isActive ? `Deactivate ${u.fullName}? They will be signed out.` : undefined} />}</td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted">No users found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
