import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { checkOrigin, clientIp, fail, ok, readJson } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { sha256 } from "@/lib/tokens";
import { resetSchema } from "@/lib/validators/auth";

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const ip = clientIp(req);
  if (!(await rateLimit(`reset:${ip}`, 10, 60 * 60 * 1000))) return fail("Too many attempts. Try again later.", 429);

  const parsed = resetSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Please fix the highlighted fields.", 400, parsed.error.flatten().fieldErrors);

  const rec = await db.authToken.findUnique({ where: { tokenHash: sha256(parsed.data.token) } });
  if (!rec || rec.type !== "PASSWORD_RESET" || rec.usedAt || rec.expiresAt < new Date()) {
    return fail("This reset link is invalid or has expired.", 400);
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await db.$transaction([
    db.user.update({ where: { id: rec.userId }, data: { passwordHash } }),
    db.authToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: rec.userId } }), // sign out everywhere
  ]);
  await audit("auth.password_reset", { actorId: rec.userId, ip });
  return ok({ message: "Password updated. You can now sign in." });
}
