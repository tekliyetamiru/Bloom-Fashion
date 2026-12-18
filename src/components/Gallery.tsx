"use client";
import { useState } from "react";

export function Gallery({ images, name }: { images: { id: string; url: string }[]; name: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="flex aspect-[3/4] items-center justify-center rounded-xl bg-ink-2 text-muted">No image</div>;
  return (
    <div>
      <div className="aspect-[3/4] overflow-hidden rounded-xl border border-gold/20 bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[i].url} alt={name} className="h-full w-full object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2">
          {images.map((im, n) => (
            <button key={im.id} onClick={() => setI(n)} className={`h-20 w-16 overflow-hidden rounded-lg border ${n === i ? "border-gold" : "border-white/10"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
