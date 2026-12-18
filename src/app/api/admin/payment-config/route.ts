import { z } from "zod";
import { audit } from "@/lib/audit";
import { superAdminOrNull } from "@/lib/auth-api";
import { isConfigured } from "@/lib/chapa";
import { db } from "@/lib/db";
import { checkOrigin, clientIp, fail, ok, readJson } from "@/lib/http";

const schema = z.object({ mode: z.enum(["DEMO", "LIVE"]), isEnabled: z.boolean() });

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const admin = await superAdminOrNull();
  if (!admin) return fail("Only a super admin can change payment settings.", 403);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request.", 400);
  const { mode, isEnabled } = parsed.data;
  if (isEnabled && !isConfigured(mode)) {
    return fail(`Cannot enable ${mode}: the ${mode} keys are missing or wrong in the server environment.`, 400);
  }
  await db.paymentConfiguration.upsert({
    where: { mode }, update: { isEnabled, updatedById: admin.id }, create: { mode, isEnabled, updatedById: admin.id },
  });
  await audit("payment.config_changed", { actorId: admin.id, entity: "PaymentConfiguration", entityId: mode, ip: clientIp(req), meta: { isEnabled } });
  return ok();
}
