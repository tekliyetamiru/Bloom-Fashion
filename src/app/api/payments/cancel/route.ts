import { z } from "zod";
import { checkOrigin, fail, ok, readJson } from "@/lib/http";
import { cancelPendingPayment } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/session";

const schema = z.object({ txRef: z.string().min(5).max(80) });

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);
  if (!(await rateLimit(`pay-cancel:${user.id}`, 20, 10 * 60 * 1000))) return fail("Too many requests.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request.", 400);
  const r = await cancelPendingPayment(parsed.data.txRef, user.id);
  if (r.state === "success") return fail("Good news: this payment actually went through.", 409);
  return ok({ state: r.state });
}
