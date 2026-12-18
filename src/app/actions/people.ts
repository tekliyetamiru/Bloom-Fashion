"use server";

import { z } from "zod";
import { audit } from "@/lib/audit";
import { NOT_ALLOWED, type Result, done, fail, getAdmin, getSuperAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { normalizeEthiopianPhone } from "@/lib/phone";

export async function toggleUserActive(userId: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  if (userId === admin.id) return fail("You can't deactivate your own account.");
  const u = await db.user.findUnique({ where: { id: userId }, include: { role: true } });
  if (!u) return fail("User not found.");
  if (u.role.name !== "CUSTOMER" && admin.role.name !== "SUPER_ADMIN") return fail("Only a super admin can change staff accounts.");
  if (u.role.name === "SUPER_ADMIN") return fail("Super admin accounts can't be deactivated here.");
  await db.user.update({ where: { id: userId }, data: { isActive: !u.isActive } });
  if (u.isActive) await db.session.deleteMany({ where: { userId } }); // sign them out immediately
  await audit("user.toggle_active", { actorId: admin.id, entity: "User", entityId: userId, meta: { isActive: !u.isActive } });
  return done(u.isActive ? "Account deactivated and signed out." : "Account reactivated.");
}

export async function setUserRole(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getSuperAdmin();
  if (!admin) return fail("Only a super admin can change roles.");
  const parsed = z.object({ userId: z.string(), role: z.enum(["CUSTOMER", "ADMIN"]) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail("Invalid role.");
  if (parsed.data.userId === admin.id) return fail("You can't change your own role.");
  const target = await db.user.findUnique({ where: { id: parsed.data.userId }, include: { role: true } });
  if (!target) return fail("User not found.");
  if (target.role.name === "SUPER_ADMIN") return fail("Super admin roles can't be changed here.");
  const role = await db.role.findUniqueOrThrow({ where: { name: parsed.data.role } });
  await db.user.update({ where: { id: target.id }, data: { roleId: role.id } });
  await db.session.deleteMany({ where: { userId: target.id } }); // force re-login with the new permissions
  await audit("user.role_change", { actorId: admin.id, entity: "User", entityId: target.id, meta: { to: parsed.data.role } });
  return done("Role updated. The user must sign in again.");
}

export async function updateCustomer(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return NOT_ALLOWED;
  const userId = String(fd.get("userId") ?? "");
  const fullName = String(fd.get("fullName") ?? "").trim();
  const phoneRaw = String(fd.get("phone") ?? "").trim();
  if (fullName.length < 2) return fail("Enter the customer's name.");
  const phone = phoneRaw ? normalizeEthiopianPhone(phoneRaw) : null;
  if (phoneRaw && !phone) return fail("Enter a valid Ethiopian phone number.");
  const target = await db.user.findUnique({ where: { id: userId }, include: { role: true } });
  if (!target) return fail("User not found.");
  if (target.role.name !== "CUSTOMER" && admin.role.name !== "SUPER_ADMIN") return fail("Only a super admin can edit staff accounts.");
  try {
    await db.user.update({ where: { id: userId }, data: { fullName, phone } });
  } catch { return fail("That phone number is already used by another account."); }
  await audit("user.update", { actorId: admin.id, entity: "User", entityId: userId });
  return done("Customer details saved.");
}

// ---------------- site settings (super admin) ----------------
const httpsUrl = z.string().trim().max(200).refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Links must start with https://");
const telegram = httpsUrl.refine((v) => v === "" || /^https:\/\/(t\.me|telegram\.me|telegram\.dog)\//.test(v), "Telegram link must look like https://t.me/yourname");
const settingsSchema = z.object({
  siteName: z.string().trim().min(2).max(40), siteDescription: z.string().trim().max(200),
  contactPhone: z.string().trim().max(20), contactEmail: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email"),
  telegramLink: telegram, facebookLink: httpsUrl, instagramLink: httpsUrl, tiktokLink: httpsUrl,
  adminNotifyEmail: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid notification email"),
});

export async function saveSettings(_: Result | null, fd: FormData): Promise<Result> {
  const admin = await getSuperAdmin();
  if (!admin) return fail("Only a super admin can change settings.");
  const parsed = settingsSchema.safeParse(Object.fromEntries([...fd].map(([k, v]) => [k, String(v)])));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form.");
  const d = { ...parsed.data };
  if (d.contactPhone) {
    const p = normalizeEthiopianPhone(d.contactPhone);
    if (!p) return fail("Enter a valid Ethiopian contact phone number.");
    d.contactPhone = p;
  }
  for (const [key, value] of Object.entries(d)) {
    await db.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  await audit("settings.update", { actorId: admin.id, entity: "SiteSetting" });
  return done("Settings saved.");
}
