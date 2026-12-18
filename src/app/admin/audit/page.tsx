import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Audit log" };
export const dynamic = "force-dynamic";

export default async function AdminAudit() {
  const me = await requireAdmin();
  if (me.role.name !== "SUPER_ADMIN") return <p className="rounded-xl border border-gold/20 bg-ink-2 p-8 text-muted">Only a super admin can view the audit log.</p>;
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 150, include: { actor: { select: { email: true } } } });
  return (
    <div>
      <h1 className="gold-text mb-5 text-3xl font-bold">Audit log</h1>
      <div className="overflow-x-auto rounded-xl border border-gold/20 bg-ink-2">
        <table className="w-full text-left text-sm">
          <thead className="text-muted"><tr><th className="p-3">When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t border-white/5 align-top">
                <td className="whitespace-nowrap p-3 text-xs">{l.createdAt.toLocaleString("en-GB")}</td>
                <td className="text-xs">{l.actor?.email ?? "system"}</td>
                <td className="font-mono text-xs text-gold">{l.action}</td>
                <td className="text-xs text-muted">{l.entity}{l.entityId && ` ${l.entityId.slice(0, 8)}…`}</td>
                <td className="max-w-xs break-all text-xs text-muted">{l.meta ? JSON.stringify(l.meta) : ""}{l.ip && ` · ${l.ip}`}</td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted">No activity recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
