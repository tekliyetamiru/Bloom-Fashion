import { isAdminRole } from "./auth";
import { getSessionUser } from "./session";

export type Result = { ok: boolean; message?: string; fieldErrors?: Record<string, string[] | undefined> };
export const fail = (message: string, fieldErrors?: Result["fieldErrors"]): Result => ({ ok: false, message, fieldErrors });
export const done = (message?: string): Result => ({ ok: true, message });

/** Every server action re-checks the session; layouts alone are NOT a security boundary. */
export async function getAdmin() {
  const u = await getSessionUser();
  return u && isAdminRole(u.role.name) ? u : null;
}
export async function getSuperAdmin() {
  const u = await getAdmin();
  return u && u.role.name === "SUPER_ADMIN" ? u : null;
}

export const NOT_ALLOWED = fail("You are not allowed to do this.");

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "item";
}

/** Only images we host ourselves (local /products, /uploads) or on Cloudinary. */
export const okImageUrl = (u: string) => /^\/(products|uploads)\/[\w.\-]+$/.test(u) || /^https:\/\/res\.cloudinary\.com\/[\w\-./%]+$/.test(u);

export const fieldErrors = (e: { flatten(): { fieldErrors: Record<string, string[] | undefined> } }) => e.flatten().fieldErrors;
