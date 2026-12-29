import { useState } from "react";
import { ChevronDown, ChevronRight, Folder, FolderOpen } from "lucide-react";
import MethodBadge from "../ui/MethodBadge";
import EmptyState from "../ui/EmptyState";

/**
 * Expandable/collapsible collection folder tree showing saved requests.
 */
function CollectionTree({
  collections = [],
  requests = [],
  activeRequestId = null,
  onSelectRequest,
}) {
  const [expanded, setExpanded] = useState(() => {
    const map = {};
    collections.forEach((c) => {
      map[c._id] = true;
    });
    map.__uncategorized = true;
    return map;
  });

  const toggle = (key) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const requestsByCollection = requests.reduce((acc, req) => {
    const key = req.collectionId || "__uncategorized";
    if (!acc[key]) acc[key] = [];
    acc[key].push(req);
    return acc;
  }, {});

  const uncategorized = requestsByCollection.__uncategorized || [];

  if (collections.length === 0 && requests.length === 0) {
    return (
      <EmptyState
        title="No saved requests"
        description="Save a request or create a collection to organize your endpoints."
        className="p-5"
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {collections.map((col) => {
        const colReqs = requestsByCollection[col._id] || [];
        const isOpen = expanded[col._id] ?? true;

        return (
          <div key={col._id} className="flex flex-col">
            <button
              type="button"
              onClick={() => toggle(col._id)}
              className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[4px] hover:bg-paper text-left cursor-pointer"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 text-muted shrink-0" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-muted shrink-0" />
                )}
                {isOpen ? (
                  <FolderOpen className="h-3.5 w-3.5 text-terracotta shrink-0" />
                ) : (
                  <Folder className="h-3.5 w-3.5 text-muted shrink-0" />
                )}
                <span className="font-display text-xs font-semibold text-ink truncate">
                  {col.name}
                </span>
              </span>
              <span className="font-mono text-[10px] text-muted shrink-0">
                {colReqs.length}
              </span>
            </button>

            {isOpen && (
              <div className="flex flex-col gap-1 pl-5 mt-1 border-l border-line ml-3.5">
                {colReqs.length === 0 ? (
                  <span className="font-mono text-[10px] text-muted py-1 pl-1">
                    Empty folder
                  </span>
                ) : (
                  colReqs.map((req) => {
                    const isActive = req._id === activeRequestId;
                    return (
                      <button
                        key={req._id}
                        type="button"
                        onClick={() => onSelectRequest?.(req)}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-[4px] text-left cursor-pointer transition-colors ${
                          isActive
                            ? "bg-terracotta-soft border border-terracotta/50"
                            : "hover:bg-paper border border-transparent"
                        }`}
                      >
                        <MethodBadge method={req.method} className="min-w-[42px] px-1 text-[9px]" />
                        <span className="text-xs text-ink truncate">{req.name}</span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        );
      })}

      {uncategorized.length > 0 && (
        <div className="flex flex-col pt-1 border-t border-line/70">
          <button
            type="button"
            onClick={() => toggle("__uncategorized")}
            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[4px] hover:bg-paper text-left cursor-pointer"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              {expanded.__uncategorized ? (
                <ChevronDown className="h-3.5 w-3.5 text-muted shrink-0" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-muted shrink-0" />
              )}
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Uncategorized
              </span>
            </span>
            <span className="font-mono text-[10px] text-muted">
              {uncategorized.length}
            </span>
          </button>

          {expanded.__uncategorized && (
            <div className="flex flex-col gap-1 pl-5 mt-1 border-l border-line ml-3.5">
              {uncategorized.map((req) => {
                const isActive = req._id === activeRequestId;
                return (
                  <button
                    key={req._id}
                    type="button"
                    onClick={() => onSelectRequest?.(req)}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-[4px] text-left cursor-pointer transition-colors ${
                      isActive
                        ? "bg-terracotta-soft border border-terracotta/50"
                        : "hover:bg-paper border border-transparent"
                    }`}
                  >
                    <MethodBadge method={req.method} className="min-w-[42px] px-1 text-[9px]" />
                    <span className="text-xs text-ink truncate">{req.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CollectionTree;
