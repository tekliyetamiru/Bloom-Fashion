import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { adminOrNull } from "@/lib/auth-api";
import { cloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";
import { checkOrigin, fail, ok } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

const MAX = 5 * 1024 * 1024;

/** Identify the real format from magic bytes - never trust the file name or declared MIME type. */
function sniff(b: Buffer): { mime: string; ext: string } | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (b.length > 12 && b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

export async function POST(req: Request) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;
  const admin = await adminOrNull();
  if (!admin) return fail("Not authorized.", 403);
  if (!(await rateLimit(`upload:${admin.id}`, 60, 10 * 60 * 1000))) return fail("Too many uploads. Please wait a few minutes.", 429);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("No file received.", 400);
  if (file.size > MAX) return fail("Image is too large (max 5 MB).", 413);
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) return fail("Only JPG, PNG or WebP images are allowed.", 415);

  try {
    if (cloudinaryConfigured()) {
      const r = await uploadToCloudinary(buf, kind.mime);
      return ok({ url: r.url, publicId: r.publicId });
    }
    if (process.env.NODE_ENV === "production") return fail("Image storage (Cloudinary) is not configured on the server.", 503);
    // Local development fallback only. Files in /public/uploads do NOT persist on Vercel.
    const name = `${randomBytes(8).toString("hex")}.${kind.ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), buf);
    return ok({ url: `/uploads/${name}`, publicId: null, local: true });
  } catch (e) {
    console.error("upload failed", e);
    return fail("Upload failed. Please try again.", 500);
  }
}
