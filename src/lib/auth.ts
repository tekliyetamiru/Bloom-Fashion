import { redirect } from "next/navigation";
import { getSessionUser } from "./session";

export const isAdminRole = (role: string) => role === "ADMIN" || role === "SUPER_ADMIN";

export async function requireUser(next = "/account") {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Authorization is enforced here on the server, not just in middleware. */
export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (!isAdminRole(user.role.name)) redirect("/account");
  return user;
}
