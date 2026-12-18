import { z } from "zod";

/**
 * Accepts: +251911234567, 251911234567, 0911234567, 911234567 (also 07… numbers).
 * Returns normalized "+251XXXXXXXXX" or null if invalid.
 */
export function normalizeEthiopianPhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-().]/g, "");
  const m = cleaned.match(/^(?:\+?251|0)?([79]\d{8})$/);
  return m ? `+251${m[1]}` : null;
}

export const ethiopianPhone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizeEthiopianPhone(v);
    if (!n) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid Ethiopian phone number (e.g. +251911234567 or 0911234567)",
      });
      return z.NEVER;
    }
    return n;
  });
