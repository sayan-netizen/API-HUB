/**
 * Minimal geometric editorial wordmark for APIHub.
 */
function Logo() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-terracotta text-ink">
        <span className="font-mono text-[11px] font-bold tracking-tighter">
          {"{}"}
        </span>
      </div>
      <span className="font-display text-sm font-bold uppercase tracking-[0.12em] text-ink">
        APIHub
      </span>
    </div>
  );
}

export default Logo;
