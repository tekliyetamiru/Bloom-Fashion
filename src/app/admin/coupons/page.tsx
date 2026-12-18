import Link from "next/link";
import type { Metadata } from "next";
import { deleteCoupon, saveCoupon, toggleCoupon } from "@/app/actions/sales";
import { ActionButton, ActionForm, Field, inputCls } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Coupons" };
export const dynamic = "force-dynamic";
const day = (d: Date | null) => (d ? d.toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" }) : "");

export default async function AdminCoupons({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin();
  const { edit } = await searchParams;
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const c = coupons.find((x) => x.id === edit);
  const card = "rounded-xl border border-gold/20 bg-ink-2 p-5";
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="gold-text mb-5 text-3xl font-bold">Coupons & promotions</h1>
        <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
          <table className="w-full text-left text-sm">
            <thead className="text-muted"><tr><th className="p-3">Code</th><th>Discount</th><th>Used</th><th>Valid</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {coupons.map((x) => (
                <tr key={x.id} className="border-t border-white/5 align-top">
                  <td className="p-3 font-mono font-semibold">{x.code}<p className="font-sans text-xs font-normal text-muted">{x.description}</p></td>
                  <td>{x.type === "PERCENT" ? `${Number(x.value)}%` : `ETB ${Number(x.value)}`}{x.minOrderEtb && <p className="text-xs text-muted">min ETB {Number(x.minOrderEtb)}</p>}</td>
                  <td>{x.usedCount}{x.usageLimit ? ` / ${x.usageLimit}` : ""}</td>
                  <td className="text-xs">{day(x.startsAt) || "now"} → {day(x.expiresAt) || "no end"}</td>
                  <td>{x.isActive ? <span className="text-green-400">On</span> : <span className="text-muted">Off</span>}</td>
                  <td className="space-x-2 whitespace-nowrap pr-3 text-right">
                    <Link href={`/admin/coupons?edit=${x.id}`} className="rounded border border-gold/50 px-2.5 py-1 text-xs text-gold hover:bg-gold/10">Edit</Link>
                    <ActionButton action={toggleCoupon.bind(null, x.id)} label={x.isActive ? "Disable" : "Enable"} />
                    <ActionButton action={deleteCoupon.bind(null, x.id)} label="Delete" tone="red" confirmText={`Delete ${x.code}?`} />
                  </td>
                </tr>
              ))}
              {coupons.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted">No coupons yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <div key={c?.id ?? "new"}>
        <ActionForm action={saveCoupon} submit={c ? "Save coupon" : "Create coupon"} className={`space-y-3 ${card}`}>
          <h2 className="font-semibold">{c ? `Edit ${c.code}` : "New coupon"}</h2>
          {c && <input type="hidden" name="id" value={c.id} />}
          <Field label="Code"><input name="code" defaultValue={c?.code} required className={`${inputCls} uppercase`} placeholder="TIMKET20" /></Field>
          <Field label="Description"><input name="description" defaultValue={c?.description ?? ""} className={inputCls} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><select name="type" defaultValue={c?.type ?? "PERCENT"} className={inputCls}><option value="PERCENT">Percent %</option><option value="FIXED">Fixed ETB</option></select></Field>
            <Field label="Value"><input name="value" type="number" step="0.01" min="0" defaultValue={c ? Number(c.value) : ""} required className={inputCls} /></Field>
            <Field label="Min order (ETB)"><input name="minOrderEtb" type="number" min="0" defaultValue={c?.minOrderEtb ? Number(c.minOrderEtb) : ""} className={inputCls} /></Field>
            <Field label="Max discount (ETB)"><input name="maxDiscountEtb" type="number" min="0" defaultValue={c?.maxDiscountEtb ? Number(c.maxDiscountEtb) : ""} className={inputCls} /></Field>
            <Field label="Uses limit"><input name="usageLimit" type="number" min="1" defaultValue={c?.usageLimit ?? ""} className={inputCls} /></Field>
            <span />
            <Field label="Starts"><input name="startsAt" type="date" defaultValue={day(c?.startsAt ?? null)} className={inputCls} /></Field>
            <Field label="Ends (inclusive)"><input name="expiresAt" type="date" defaultValue={day(c?.expiresAt ?? null)} className={inputCls} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={c?.isActive ?? true} /> Active</label>
        </ActionForm>
        {c && <Link href="/admin/coupons" className="mt-2 inline-block text-sm text-gold">Cancel editing</Link>}
      </div>
    </div>
  );
}
