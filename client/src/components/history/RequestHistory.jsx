import { Clock, Trash2 } from "lucide-react";
import MethodBadge from "../ui/MethodBadge";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import { formatRelativeTime } from "../../utils/historyStorage";

function RequestHistory({ entries = [], onSelect, onClear, title = "Session History" }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
          {title} ({entries.length})
        </span>
        {onClear && entries.length > 0 && (
          <Button variant="ghost" size="sm" onClick={onClear} className="px-2 py-1">
            <Trash2 className="h-3 w-3" strokeWidth={1.75} />
            Clear
          </Button>
        )}
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title="Empty log"
          description="Executed requests appear here. Credentials are never stored."
          className="p-5"
        />
      ) : (
        <div className="flex flex-col gap-2">
          {entries.map((entry) => {
            const isOk = entry.status >= 200 && entry.status < 300;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelect?.(entry)}
                className="w-full text-left flex flex-col gap-1.5 p-3 bg-paper/70 border border-line rounded-[4px] hover:border-ink/35 hover:bg-surface cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <MethodBadge method={entry.method} className="min-w-[48px] text-[9px]" />
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-ink">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isOk ? "bg-terracotta" : "bg-ink"
                      }`}
                    />
                    {entry.status}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-ink truncate">{entry.url}</p>
                <div className="flex items-center justify-between text-[10px] font-mono text-muted">
                  <span className="tabular-nums">{entry.duration} ms</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5" strokeWidth={1.75} />
                    {formatRelativeTime(entry.timestamp)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default RequestHistory;
