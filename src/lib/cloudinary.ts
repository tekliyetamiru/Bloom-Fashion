import { createHash } from "crypto";

const cloud = () => process.env.CLOUDINARY_CLOUD_NAME ?? "";
const key = () => process.env.CLOUDINARY_API_KEY ?? "";
const secret = () => process.env.CLOUDINARY_API_SECRET ?? "";
export const cloudinaryConfigured = () => !!(cloud() && key() && secret());

// Cloudinary signature: sha1 of the sorted "k=v&k=v" params (excluding file/api_key) + API secret.
const sign = (p: Record<string, string>) =>
  createHash("sha1").update(Object.keys(p).sort().map((k) => `${k}=${p[k]}`).join("&") + secret()).digest("hex");

export async function uploadToCloudinary(buf: Buffer, mime: string): Promise<{ url: string; publicId: string }> {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = "bloom-fashion/products";
  const fd = new FormData();
  fd.append("file", `data:${mime};base64,${buf.toString("base64")}`);
  fd.append("api_key", key());
  fd.append("timestamp", timestamp);
  fd.append("folder", folder);
  fd.append("signature", sign({ folder, timestamp }));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud()}/image/upload`, { method: "POST", body: fd });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.secure_url) throw new Error(json?.error?.message ?? "Cloudinary upload failed");
  return { url: json.secure_url as string, publicId: json.public_id as string };
}

export async function destroyFromCloudinary(publicId: string) {
  if (!cloudinaryConfigured() || !publicId) return;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const fd = new FormData();
  fd.append("public_id", publicId); fd.append("api_key", key()); fd.append("timestamp", timestamp);
  fd.append("signature", sign({ public_id: publicId, timestamp }));
  await fetch(`https://api.cloudinary.com/v1_1/${cloud()}/image/destroy`, { method: "POST", body: fd }).catch(() => {});
}
