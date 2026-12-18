import Link from "next/link";
import { notFound } from "next/navigation";
import { setUserRole, toggleUserActive, updateCustomer } from "@/app/actions/people";
import { ActionButton, ActionForm, Field, inputCls } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { formatETB } from "@/lib/currency";
import { db } from "@/lib/db";
import { statusStyle } from "@/lib/order-status";

export const dynamic = "force-dynamic";

export default async function AdminCustomer({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  const u = await db.user.findUnique({ where: { id }, include: { role: true, addresses: true, orders: { orderBy: { createdAt: "desc" }, take: 30 } } });
  if (!u) notFound();
  const spent = u.orders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + Number(o.totalEtb), 0);
  const card = "rounded-xl border border-gold/20 bg-ink-2 p-5";
  const canEdit = u.role.name === "CUSTOMER" || me.role.name === "SUPER_ADMIN";
  return (
    <div className="space-y-6">
      <div><Link href="/admin/customers" className="text-sm text-gold">← Customers</Link><h1 className="gold-text mt-1 text-3xl font-bold">{u.fullName}</h1><p className="text-sm text-muted">{u.email} · joined {u.createdAt.toLocaleDateString("en-GB")} · {u.role.name}</p></div>
      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 font-semibold">Details</h2>
          {canEdit ? (
            <ActionForm action={updateCustomer} submit="Save details">
              <input type="hidden" name="userId" value={u.id} />
              <Field label="Full name"><input name="fullName" defaultValue={u.fullName} className={inputCls} /></Field>
              <Field label="Phone"><input name="phone" defaultValue={u.phone ?? ""} placeholder="+251…" className={inputCls} /></Field>
            </ActionForm>
          ) : <p className="text-sm text-muted">Only a super admin can edit staff accounts.</p>}
          <p className="mt-4 text-sm text-muted">Lifetime spend (non-cancelled): <b className="text-gold">{formatETB(spent)}</b></p>
          {u.id !== me.id && <div className="mt-3"><ActionButton action={toggleUserActive.bind(null, u.id)} label={u.isActive ? "Deactivate account" : "Reactivate account"} tone={u.isActive ? "red" : "green"} /></div>}
        </section>
        <section className={card}>
          <h2 className="mb-3 font-semibold">Addresses</h2>
          {u.addresses.length === 0 ? <p className="text-sm text-muted">No saved addresses.</p> : <ul className="space-y-2 text-sm">{u.addresses.map((a) => <li key={a.id} className="rounded border border-white/10 p-2">{a.fullName} · {a.phone}<br /><span className="text-muted">{a.city}, {a.street}</span></li>)}</ul>}
          {me.role.name === "SUPER_ADMIN" && u.id !== me.id && u.role.name !== "SUPER_ADMIN" && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <h3 className="mb-2 text-sm font-semibold">Role (super admin)</h3>
              <ActionForm action={setUserRole} submit="Change role" inline className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="userId" value={u.id} />
                <select name="role" defaultValue={u.role.name} className={`${inputCls} !w-40`}><option value="CUSTOMER">Customer</option><option value="ADMIN">Admin</option></select>
              </ActionForm>
            </div>
          )}
        </section>
      </div>
      <section className={card}>
        <h2 className="mb-3 font-semibold">Order history ({u.orders.length})</h2>
        <table className="w-full text-left text-sm"><tbody>
          {u.orders.map((o) => <tr key={o.id} className="border-t border-white/5"><td className="py-2"><Link href={`/admin/orders/${o.id}`} className="text-gold">{o.orderNumber}</Link></td><td>{o.createdAt.toLocaleDateString("en-GB")}</td><td>{formatETB(o.totalEtb)}</td><td><span className={`rounded-full px-2.5 py-0.5 text-xs ${statusStyle[o.status]}`}>{o.status}</span></td></tr>)}
          {u.orders.length === 0 && <tr><td className="py-4 text-muted">No orders yet.</td></tr>}
        </tbody></table>
      </section>
    </div>
  );
}
