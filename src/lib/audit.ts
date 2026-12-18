import { db } from "./db";

export async function audit(action: string, opts: { actorId?: string | null; entity?: string; entityId?: string; meta?: object; ip?: string } = {}) {
  try {
    await db.auditLog.create({
      data: { action, actorId: opts.actorId ?? null, entity: opts.entity, entityId: opts.entityId, meta: opts.meta, ip: opts.ip },
    });
  } catch (e) {
    console.error("audit log failed", e);
  }
}
