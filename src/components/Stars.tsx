export function Stars({ avg, count }: { avg: number; count?: number }) {
  const full = Math.round(avg);
  return (
    <span className="inline-flex items-center gap-1 text-xs">
      <span className="text-gold" aria-label={`${avg.toFixed(1)} out of 5`}>{"★".repeat(full)}<span className="text-white/20">{"★".repeat(5 - full)}</span></span>
      {count !== undefined && <span className="text-muted">({count})</span>}
    </span>
  );
}
