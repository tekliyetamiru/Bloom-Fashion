import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { verifyEmailMessage } from "@/lib/auth-emails";
import { queueEmail, sendEmail } from "@/lib/email";
import { checkOrigin, clientIp, fail, ok, readJson } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { newToken, sha256 } from "@/lib/tokens";
import { registerSchema } from "@/lib/validators/auth";

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const ip = clientIp(req);
  if (!(await rateLimit(`register:${ip}`, 5, 60 * 60 * 1000))) return fail("Too many sign-up attempts. Try again later.", 429);

  const parsed = registerSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Please fix the highlighted fields.", 400, parsed.error.flatten().fieldErrors);
  const { fullName, email, phone, password } = parsed.data;

  const clash = await db.user.findFirst({ where: { OR: [{ email }, ...(phone ? [{ phone }] : [])] }, select: { email: true } });
  if (clash) {
    return fail(clash.email === email ? "An account with this email already exists." : "This phone number is already registered.", 409);
  }

  try {
    const role = await db.role.findUniqueOrThrow({ where: { name: "CUSTOMER" } });
    const user = await db.user.create({
      data: { fullName, email, phone, passwordHash: await hashPassword(password), roleId: role.id, cart: { create: {} } },
    });

    const token = newToken();
    await db.authToken.create({
      data: { userId: user.id, type: "EMAIL_VERIFY", tokenHash: sha256(token), expiresAt: new Date(Date.now() + 24 * 3600 * 1000) },
    });
    const m = verifyEmailMessage(fullName, token);
    queueEmail(() => sendEmail(email, m.subject, m.text, m.html)); // sent after the response, so sign-up stays fast

    await createSession(user.id, { ip, userAgent: req.headers.get("user-agent") });
    return ok({ redirect: "/account" }, 201);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("Email or phone already registered.", 409);
    console.error(e);
    return fail("Could not create account.", 500);
  }
}
