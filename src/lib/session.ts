import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./db";
import { newToken, sha256 } from "./tokens";

export const SESSION_COOKIE = "sid";
const TTL_MS = 14 * 24 * 60 * 60 * 1000;

/** Opaque random token in an HttpOnly cookie; only its SHA-256 is stored in the DB. */
export async function createSession(userId: string, meta: { ip?: string; userAgent?: string | null }) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + TTL_MS);
  await db.session.create({
    data: { tokenHash: sha256(token), userId, expiresAt, ip: meta.ip, userAgent: meta.userAgent?.slice(0, 255) },
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export const getSessionUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { include: { role: true } } },
  });
  if (!s || s.expiresAt < new Date() || !s.user.isActive) return null;
  return s.user;
});

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  // Clear the cookie first so the user is signed out even if the database is slow or down.
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0, expires: new Date(0),
  });
  if (token) {
    try { await db.session.deleteMany({ where: { tokenHash: sha256(token) } }); }
    catch (e) { console.error("session cleanup failed (cookie already cleared)", e); }
  }
}
