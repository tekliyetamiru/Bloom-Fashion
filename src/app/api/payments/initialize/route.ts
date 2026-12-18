import { z } from "zod";
import { checkOrigin, fail, ok, readJson } from "@/lib/http";
import { createPaymentForOrder } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/session";

const schema = z.object({ orderId: z.string().min(1), mode: z.enum(["DEMO", "LIVE"]) });

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const user = await getSessionUser();
  if (!user) return fail("Please sign in.", 401);
  if (!(await rateLimit(`pay-init:${user.id}`, 10, 10 * 60 * 1000))) return fail("Too many payment attempts. Please wait a few minutes.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request.", 400);

  const r = await createPaymentForOrder(user.id, parsed.data.orderId, parsed.data.mode);
  return r.ok ? ok({ checkoutUrl: r.checkoutUrl }) : fail(r.message, 400);
}
