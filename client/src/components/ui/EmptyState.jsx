import { Inbox } from "lucide-react";

/**
 * Minimal architectural dashed empty state container.
 */
function EmptyState({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  description = "Add an item or adjust your filters to inspect entries here.",
  action,
  className = "",
}) {
  return (
    <div
      className={`border border-dashed border-ink/25 rounded-[6px] p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-2.5 bg-surface/50 ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper text-muted">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </div>
      <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink mt-1">
        {title}
      </h3>
      <p className="text-sm text-muted max-w-md leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export default EmptyState;
