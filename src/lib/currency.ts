const fmt = new Intl.NumberFormat("en-ET", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format any number/Decimal-like value as "ETB 1,250.00". */
export function formatETB(value: number | string | { toString(): string }): string {
  const n = typeof value === "number" ? value : Number(value.toString());
  return `ETB ${fmt.format(n)}`;
}

/** Work in integer cents to avoid float drift when summing money. */
export const toCents = (n: number) => Math.round(n * 100);
export const fromCents = (c: number) => c / 100;
