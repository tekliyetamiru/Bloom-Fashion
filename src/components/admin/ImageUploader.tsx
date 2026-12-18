"use client";

import { useRef, useState } from "react";

export interface Img { id?: string; url: string; publicId?: string | null }

/** Shrinks big phone photos in the browser first (max 1600px) so uploads are fast on mobile data. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/jpeg", 0.85));
  } catch { return file; }
}

export function ImageUploader({ value, onChange, max = 8 }: { value: Img[]; onChange: (v: Img[]) => void; max?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setErr(null); setNote(null);
    let list = [...value];
    for (const f of Array.from(files).slice(0, max - list.length)) {
      const fd = new FormData();
      fd.append("file", await shrink(f), f.name.replace(/\.\w+$/, "") + ".jpg");
      try {
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const d = await res.json();
        if (!d.ok) { setErr(d.message ?? "Upload failed."); break; }
        list = [...list, { url: d.url, publicId: d.publicId }];
        if (d.local) setNote("Saved to local /public/uploads (development only). Configure Cloudinary before deploying.");
      } catch { setErr("Network error while uploading."); break; }
    }
    onChange(list);
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  const move = (i: number, d: number) => {
    const l = [...value]; const j = i + d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]]; onChange(l);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {value.map((im, i) => (
          <div key={im.id ?? im.url} className="w-24">
            <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-gold/30 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.url} alt="" className="h-full w-full object-cover" />
              {i === 0 && <span className="absolute left-1 top-1 rounded bg-gold px-1.5 text-[10px] font-bold text-ink">MAIN</span>}
            </div>
            <div className="mt-1 flex justify-between text-xs">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 disabled:opacity-30">◀</button>
              <button type="button" onClick={() => onChange(value.filter((_, n) => n !== i))} className="text-red-400">✕</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} className="px-1 disabled:opacity-30">▶</button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <button type="button" onClick={() => input.current?.click()} disabled={busy}
            className="flex aspect-[3/4] w-24 items-center justify-center rounded-lg border border-dashed border-gold/50 text-center text-xs text-gold hover:bg-gold/10 disabled:opacity-50">
            {busy ? "Uploading…" : "+ Add photos"}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => pick(e.target.files)} />
      {err && <p className="mt-2 text-sm text-red-400">{err}</p>}
      {note && <p className="mt-2 text-xs text-yellow-400">{note}</p>}
      <p className="mt-2 text-xs text-muted">JPG, PNG or WebP · max 5 MB each · first photo is the main one.</p>
    </div>
  );
}
