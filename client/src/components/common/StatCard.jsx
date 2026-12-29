/**
 * Minimal architectural statistic cell.
 */
function StatCard({ label, value, hint, index }) {
  return (
    <div className="flex flex-col justify-between gap-4 p-6 bg-surface border border-line rounded-[6px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
          {label}
        </span>
        {index && (
          <span className="font-mono text-[10px] text-terracotta font-semibold">
            {index}
          </span>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <span className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-ink leading-none tabular-nums">
          {value}
        </span>
        {hint && (
          <span className="font-mono text-[11px] text-muted text-right">
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}

export default StatCard;
