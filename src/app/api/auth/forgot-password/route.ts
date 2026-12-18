import { db } from "@/lib/db";
import { resetPasswordMessage } from "@/lib/auth-emails";
import { queueEmail, sendEmail } from "@/lib/email";
import { checkOrigin, clientIp, fail, ok, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { newToken, sha256 } from "@/lib/tokens";
import { forgotSchema } from "@/lib/validators/auth";

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const ip = clientIp(req);
  if (!(await rateLimit(`forgot:${ip}`, 5, 60 * 60 * 1000))) return fail("Too many requests. Try again later.", 429);

  const parsed = forgotSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Enter a valid email.", 400);

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (user?.isActive) {
    await db.authToken.deleteMany({ where: { userId: user.id, type: "PASSWORD_RESET" } });
    const token = newToken();
    await db.authToken.create({
      data: { userId: user.id, type: "PASSWORD_RESET", tokenHash: sha256(token), expiresAt: new Date(Date.now() + 3600 * 1000) },
    });
    const m = resetPasswordMessage(token);
    const to = user.email;
    // Queued: the response time is the same whether or not the account exists.
    queueEmail(() => sendEmail(to, m.subject, m.text, m.html));
  }
  // Same response whether or not the account exists (no account enumeration).
  return ok({ message: "If that email is registered, a reset link has been sent." });
}
