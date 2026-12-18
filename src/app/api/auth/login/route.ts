import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { isAdminRole } from "@/lib/auth";
import { checkOrigin, clientIp, fail, ok, readJson, safeNext } from "@/lib/http";
import { burnPasswordCheck, verifyPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { loginSchema } from "@/lib/validators/auth";

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const ip = clientIp(req);

  const parsed = loginSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Enter a valid email and password.", 400, parsed.error.flatten().fieldErrors);
  const { email, password, next } = parsed.data;

  // Limit per IP and per account to slow credential stuffing / brute force.
  if (!(await rateLimit(`login-ip:${ip}`, 20, 15 * 60 * 1000)) || !(await rateLimit(`login-acct:${email}`, 8, 15 * 60 * 1000))) {
    return fail("Too many login attempts. Please wait 15 minutes.", 429);
  }

  const user = await db.user.findUnique({ where: { email }, include: { role: true } });
  const valid = user ? await verifyPassword(password, user.passwordHash) : (await burnPasswordCheck(password), false);
  if (!user || !valid) {
    await audit("auth.login_failed", { ip, meta: { email } });
    return fail("Invalid email or password.", 401);
  }
  if (!user.isActive) return fail("This account has been deactivated. Please contact support.", 403);

  await createSession(user.id, { ip, userAgent: req.headers.get("user-agent") });
  await db.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } }); // tidy expired sessions
  const admin = isAdminRole(user.role.name);
  if (admin) await audit("auth.admin_login", { actorId: user.id, ip });
  return ok({ redirect: safeNext(next, admin ? "/admin" : "/account") });
}
