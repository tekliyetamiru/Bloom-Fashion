import { isAdminRole } from "./auth";
import { getSessionUser } from "./session";

export async function adminOrNull() {
  const u = await getSessionUser();
  return u && isAdminRole(u.role.name) ? u : null;
}
export async function superAdminOrNull() {
  const u = await adminOrNull();
  return u && u.role.name === "SUPER_ADMIN" ? u : null;
}
