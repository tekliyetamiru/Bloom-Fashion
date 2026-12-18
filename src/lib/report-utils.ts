// Pure helpers (no database) so they can be unit-tested.
export const TZ = "Africa/Addis_Ababa";
export type Period = "day" | "week" | "month" | "year";

/** YYYY-MM-DD of an instant in Ethiopian local time (UTC+3). */
export const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });

export function periodKey(d: Date, p: Period): string {
  const day = dayKey(d);
  if (p === "day") return day;
  if (p === "month") return day.slice(0, 7);
  if (p === "year") return day.slice(0, 4);
  const [y, m, dd] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, dd));
  dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7)); // back to Monday
  return `Week of ${dt.toISOString().slice(0, 10)}`;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** Dates are Ethiopian calendar days: from = 00:00, to = 23:59:59 local time. Range is capped. */
export function parseRange(from?: string | null, to?: string | null, defaultDays = 30) {
  let end = to && ISO.test(to) ? new Date(`${to}T23:59:59.999+03:00`) : new Date();
  let start = from && ISO.test(from) ? new Date(`${from}T00:00:00+03:00`) : new Date(end.getTime() - defaultDays * 86_400_000);
  if (isNaN(+end)) end = new Date();
  if (isNaN(+start)) start = new Date(end.getTime() - defaultDays * 86_400_000);
  if (start > end) [start, end] = [end, start];
  const MAX = 1100 * 86_400_000;
  if (end.getTime() - start.getTime() > MAX) start = new Date(end.getTime() - MAX);
  return { start, end };
}

/** Stops spreadsheet formula injection: a cell like =HYPERLINK(...) typed by a customer must stay text. */
export const csvSafe = <T,>(v: T): T | string => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

/** pdf-lib's built-in fonts only support Latin characters; replace anything else (e.g. Amharic) with "?". */
export const pdfSafe = (s: string) => s.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");

export const fileSafe = (s: string) => s.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase();
