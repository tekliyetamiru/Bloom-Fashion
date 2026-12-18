import { db } from "@/lib/db";
import { verifyEmailMessage } from "@/lib/auth-emails";
import { queueEmail, sendEmail } from "@/lib/email";
import { checkOrigin, fail, ok } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/session";
import { newToken, sha256 } from "@/lib/tokens";

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);
  if (user.emailVerifiedAt) return ok({ message: "Your email is already verified." });
  if (!(await rateLimit(`resend-verify:${user.id}`, 3, 60 * 60 * 1000))) return fail("Too many requests. Please try again in an hour.", 429);

  await db.authToken.deleteMany({ where: { userId: user.id, type: "EMAIL_VERIFY" } });
  const token = newToken();
  await db.authToken.create({ data: { userId: user.id, type: "EMAIL_VERIFY", tokenHash: sha256(token), expiresAt: new Date(Date.now() + 24 * 3600 * 1000) } });
  const m = verifyEmailMessage(user.fullName, token);
  queueEmail(() => sendEmail(user.email, m.subject, m.text, m.html));
  return ok({ message: `Verification email sent to ${user.email}. Check your inbox and spam folder.` });
}
