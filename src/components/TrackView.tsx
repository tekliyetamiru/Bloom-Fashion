"use client";
import { useEffect } from "react";

/** Remembers the last 8 viewed product slugs in a plain cookie (not sensitive; no login needed). */
export function TrackView({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      const m = document.cookie.match(/(?:^|; )rv=([^;]*)/);
      const list = (m ? decodeURIComponent(m[1]).split(",") : []).filter((s) => s && s !== slug);
      document.cookie = `rv=${encodeURIComponent([slug, ...list].slice(0, 8).join(","))}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    } catch { /* cookies disabled */ }
  }, [slug]);
  return null;
}
