import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Trash2 } from "lucide-react";
import RequestItem from "../components/common/RequestItem";
import SectionHeader from "../components/ui/SectionHeader";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";
import { useHistory } from "../context/HistoryContext";
import { formatRelativeTime, getHistoryGroupLabel } from "../utils/historyStorage";

const METHOD_FILTERS = ["ALL", "GET", "POST", "PUT", "PATCH", "DELETE"];

function HistoryPage() {
  const navigate = useNavigate();
  const { searchQuery = "", setSearchQuery } = useOutletContext() || {};
  const { history, clearHistory } = useHistory();
  const [methodFilter, setMethodFilter] = useState("ALL");

  const normalized = searchQuery.trim().toLowerCase();

  const filtered = history.filter((req) => {
    const matchesMethod =
      methodFilter === "ALL" || req.method === methodFilter;
    const matchesQuery =
      !normalized ||
      (req.name || "").toLowerCase().includes(normalized) ||
      req.url.toLowerCase().includes(normalized) ||
      req.method.toLowerCase().includes(normalized);
    return matchesMethod && matchesQuery;
  });

  const groups = filtered.reduce((acc, req) => {
    const key = getHistoryGroupLabel(req.timestamp);
    if (!acc[key]) acc[key] = [];
    acc[key].push(req);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        index="LOG"
        title="History"
        meta={`${filtered.length} entries`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {METHOD_FILTERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethodFilter(m)}
                  className={`px-2.5 py-1 rounded-full border font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors ${
                    methodFilter === m
                      ? "bg-terracotta text-ink border-terracotta font-semibold"
                      : "bg-surface text-muted border-line hover:text-ink"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            {history.length > 0 && (
              <Button variant="danger" size="sm" pill onClick={clearHistory}>
                <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                Clear
              </Button>
            )}
          </div>
        }
      />

      {Object.keys(groups).length > 0 ? (
        <div className="flex flex-col gap-8">
          {Object.entries(groups).map(([groupLabel, items]) => (
            <div key={groupLabel} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                  {groupLabel}
                </span>
                <div className="flex-1 border-t border-line" />
              </div>
              <div className="flex flex-col gap-2">
                {items.map((req) => (
                  <RequestItem
                    key={req.id}
                    request={{
                      ...req,
                      name: req.name || `${req.method} Request`,
                      statusText: `${req.status}${req.statusText ? ` ${req.statusText}` : ""}`,
                      modified: formatRelativeTime(req.timestamp),
                    }}
                    onSelect={() =>
                      navigate("/workspace", { state: { request: req } })
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : history.length === 0 ? (
        <EmptyState
          title="No history yet"
          description="Send a request from the Workspace to record it locally. Authentication credentials are never stored."
          action={
            <Button variant="primary" size="sm" pill onClick={() => navigate("/workspace")}>
              Open Workspace
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="No matching entries"
          description="Adjust your method filter or clear the search input."
          action={
            <Button
              variant="surface"
              size="sm"
              pill
              onClick={() => {
                setMethodFilter("ALL");
                setSearchQuery?.("");
              }}
            >
              Reset Filters
            </Button>
          }
        />
      )}
    </div>
  );
}

export default HistoryPage;
