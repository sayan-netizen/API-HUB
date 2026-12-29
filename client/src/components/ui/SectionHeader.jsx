/**
 * Editorial section header with small uppercase monospace index label.
 */
function SectionHeader({ index, title, meta, action, className = "" }) {
  return (
    <div
      className={`flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-line ${className}`}
    >
      <div className="flex flex-col gap-1">
        {index && (
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
            {index}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-ink leading-none">
            {title}
          </h2>
          {meta && (
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
              [{meta}]
            </span>
          )}
        </div>
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export default SectionHeader;
