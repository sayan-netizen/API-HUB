import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { ArrowRight, ArrowUpRight, FolderKanban } from "lucide-react";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import SectionHeader from "../components/ui/SectionHeader";
import EmptyState from "../components/ui/EmptyState";
import StatCard from "../components/common/StatCard";
import RequestItem from "../components/common/RequestItem";
import { useAuth } from "../context/AuthContext";
import { useHistory } from "../context/HistoryContext";
import { collectionService } from "../services/collectionService";
import { formatRelativeTime } from "../utils/historyStorage";

const WORKFLOW_STEPS = [
  {
    index: "01",
    tag: "INPUT",
    title: "Request Configuration",
    description:
      "Compose HTTP methods, query parameters, custom headers, JSON payloads, and in-memory auth schemes.",
    snippet: `GET /v1/users?status=active\nAccept: application/json`,
    accent: "bg-slate-soft border-slate/70",
  },
  {
    index: "02",
    tag: "RUNTIME",
    title: "API Execution",
    description:
      "Dispatch live requests directly through the browser Fetch engine with AbortController cancellation.",
    snippet: `fetch(url, { method, headers,\n  signal: controller.signal })`,
    accent: "bg-terracotta-soft border-terracotta/60",
  },
  {
    index: "03",
    tag: "OUTPUT",
    title: "Response Analysis",
    description:
      "Inspect status codes, timing, byte sizes, headers, and syntax-highlighted JSON or plain text bodies.",
    snippet: `{ "status": 200,\n  "elapsed": "124ms" }`,
    accent: "bg-sand-soft border-sand/70",
  },
];

function DashboardPage() {
  const navigate = useNavigate();
  const { searchQuery = "", setSearchQuery } = useOutletContext() || {};
  const { isAuthenticated } = useAuth();
  const { history } = useHistory();
  const [collectionCount, setCollectionCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setCollectionCount(0);
      return;
    }
    let active = true;
    collectionService
      .list()
      .then((list) => {
        if (active) setCollectionCount(Array.isArray(list) ? list.length : 0);
      })
      .catch(() => {
        if (active) setCollectionCount(0);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRequests = normalizedQuery
    ? history.filter(
        (req) =>
          (req.name || "").toLowerCase().includes(normalizedQuery) ||
          req.url.toLowerCase().includes(normalizedQuery) ||
          req.method.toLowerCase().includes(normalizedQuery)
      )
    : history.slice(0, 5);

  const successCount = history.filter(
    (req) => req.status >= 200 && req.status < 300
  ).length;

  const openRequest = (request) => {
    navigate("/workspace", { state: { request } });
  };

  return (
    <div className="flex flex-col gap-16 sm:gap-20">
      {/* Editorial Hero Section */}
      <section className="pt-4 sm:pt-10 pb-2 flex flex-col gap-8">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="terracotta">
            <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
            v0.3 Editorial Workspace
          </Badge>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Swiss Grid · Browser Fetch Engine
          </span>
        </div>

        <div className="flex flex-col gap-7 max-w-5xl">
          <h1 className="font-display text-[clamp(2.8rem,7.2vw,6.2rem)] font-bold uppercase tracking-[-0.035em] leading-[0.94] text-ink">
            The Workspace
            <br />
            For{" "}
            <span className="inline-block bg-terracotta text-ink px-3 sm:px-4 pb-1 rounded-[4px]">
              API
            </span>
            <br />
            Development
          </h1>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pt-2">
            <p className="text-base sm:text-lg text-muted max-w-lg leading-relaxed">
              Build, test, organise and understand your APIs in one workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="lg"
                pill
                onClick={() => navigate("/workspace")}
              >
                <span>Open Workspace</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
              </Button>
              <Button
                variant="surface"
                size="lg"
                pill
                onClick={() => navigate("/collections")}
              >
                <FolderKanban className="h-4 w-4 text-muted" strokeWidth={2} />
                <span>Explore Collections</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 01 — Technical Workflow Diagram */}
      <section className="flex flex-col gap-6">
        <SectionHeader
          index="01 / ARCHITECTURE"
          title="How APIHub Works"
          meta="Request Lifecycle"
        />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto_1fr] gap-4 lg:gap-0 items-stretch">
          {WORKFLOW_STEPS.map((step, i) => (
            <div key={step.index} className="contents">
              <div className="flex flex-col justify-between gap-5 p-6 bg-surface border border-line rounded-[6px] editorial-interactive">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-terracotta">
                    {step.index} — {step.tag}
                  </span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full border ${step.accent}`}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-ink">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <pre className="p-3 bg-paper border border-line rounded-[4px] font-mono text-[11px] leading-relaxed text-ink/85 overflow-x-auto">
                  {step.snippet}
                </pre>
              </div>

              {i < WORKFLOW_STEPS.length - 1 && (
                <div className="hidden lg:flex items-center justify-center w-14 shrink-0 relative">
                  <div className="w-full border-t border-dashed border-ink/30 relative overflow-hidden">
                    <span className="flow-dot absolute -top-[3px] left-0 h-1.5 w-1.5 rounded-full bg-terracotta" />
                  </div>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-terracotta absolute right-0.5 bg-paper"
                    strokeWidth={2}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 02 — Workspace Metrics */}
      <section className="flex flex-col gap-6">
        <SectionHeader
          index="02 / TELEMETRY"
          title="Workspace Overview"
          meta="Live Session"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            index="A"
            label="Total Requests"
            value={String(history.length).padStart(2, "0")}
            hint={history.length === 1 ? "Executed locally" : "Stored in history"}
          />
          <StatCard
            index="B"
            label="Collections"
            value={String(collectionCount).padStart(2, "0")}
            hint={isAuthenticated ? "Saved folders" : "Sign in to sync"}
          />
          <StatCard
            index="C"
            label="Successful (2xx)"
            value={String(successCount).padStart(2, "0")}
            hint="Verified responses"
          />
        </div>
      </section>

      {/* 03 — Recent Requests */}
      <section className="flex flex-col gap-6">
        <SectionHeader
          index="03 / LOG"
          title="Recent Requests"
          meta={`${filteredRequests.length} entries`}
          action={
            <Button
              variant="outline"
              size="sm"
              pill
              onClick={() => navigate("/history")}
            >
              View History
            </Button>
          }
        />

        {filteredRequests.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {filteredRequests.map((req) => (
              <RequestItem
                key={req.id}
                request={{
                  ...req,
                  name: req.name || `${req.method} Request`,
                  statusText: `${req.status}${req.statusText ? ` ${req.statusText}` : ""}`,
                  modified: formatRelativeTime(req.timestamp),
                }}
                onSelect={() => openRequest(req)}
              />
            ))}
          </div>
        ) : history.length === 0 ? (
          <EmptyState
            title="No requests executed yet"
            description="Open the workspace to dispatch a real HTTP request and inspect live responses."
            action={
              <Button
                variant="primary"
                size="sm"
                pill
                onClick={() => navigate("/workspace")}
              >
                Open Workspace
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="No matching requests"
            description={`Nothing matched "${searchQuery}". Try another keyword or clear your filter.`}
            action={
              <Button
                variant="surface"
                size="sm"
                pill
                onClick={() => setSearchQuery?.("")}
              >
                Clear Filter
              </Button>
            }
          />
        )}
      </section>
    </div>
  );
}

export default DashboardPage;
