import { ArrowUpRight, Clock } from "lucide-react";
import MethodBadge from "../ui/MethodBadge";

/**
 * Editorial hairline request list item.
 */
function RequestItem({ request, onSelect }) {
  const isSuccess = request.status >= 200 && request.status < 300;
  const isError = request.status >= 400;

  const dotColor = isSuccess
    ? "bg-terracotta"
    : isError
      ? "bg-ink"
      : "bg-sand";

  return (
    <button
      type="button"
      onClick={() => onSelect && onSelect(request)}
      className="group w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-surface border border-line rounded-[6px] transition-all duration-150 hover:border-ink/35 hover:bg-paper/60 cursor-pointer"
    >
      {/* Left: Method + Name + URL */}
      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
        <MethodBadge method={request.method} className="mt-0.5 sm:mt-0" />
        <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4">
          <span className="font-display text-sm font-semibold text-ink truncate shrink-0 sm:max-w-[190px]">
            {request.name}
          </span>
          <span className="font-mono text-xs text-muted truncate">
            {request.url}
          </span>
        </div>
      </div>

      {/* Right: Status dot + duration/time + arrow */}
      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-[66px] sm:pl-0">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-ink">
          <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
          {request.statusText}
        </span>

        {typeof request.duration === "number" && (
          <span className="hidden md:inline font-mono text-[11px] text-muted tabular-nums">
            {request.duration} ms
          </span>
        )}

        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted whitespace-nowrap">
          <Clock className="h-3 w-3" strokeWidth={1.75} />
          {request.modified}
        </span>

        <ArrowUpRight
          className="h-3.5 w-3.5 text-muted/60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-terracotta hidden sm:block"
          strokeWidth={2}
        />
      </div>
    </button>
  );
}

export default RequestItem;
