import { checkOrigin, ok } from "@/lib/http";
import { destroySession } from "@/lib/session";

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  await destroySession();
  return ok({ redirect: "/" });
}
