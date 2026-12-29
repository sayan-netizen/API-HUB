/**
 * Compact uppercase monospace technical badge.
 */
function Badge({ children, tone = "neutral", className = "" }) {
  const tones = {
    neutral: "bg-paper text-muted border-line",
    surface: "bg-surface text-ink border-line",
    terracotta: "bg-terracotta-soft text-ink border-terracotta/50",
    solidTerracotta: "bg-terracotta text-ink border-terracotta",
    sand: "bg-sand-soft text-ink border-sand/70",
    slate: "bg-slate-soft text-ink border-slate/70",
    ink: "bg-ink text-surface border-ink",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 border rounded-[3px] font-mono text-[10px] font-medium uppercase tracking-wider ${tones[tone] || tones.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

export default Badge;
