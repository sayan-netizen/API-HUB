import { useState } from "react";
import { AlertOctagon, Ban, Loader2, Radio, WifiOff } from "lucide-react";
import Card from "../ui/Card";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
import ResponseBody from "./ResponseBody";
import ResponseHeaders from "./ResponseHeaders";
import TestResultsPanel from "./TestResultsPanel";
import { formatBytes } from "../../services/requestService";

const RESPONSE_TABS = [
  { id: "body", label: "Body" },
  { id: "headers", label: "Headers" },
  { id: "cookies", label: "Cookies" },
  { id: "tests", label: "Test Results" },
];

function getStatusTone(httpStatus) {
  if (httpStatus >= 200 && httpStatus < 300) return "solidTerracotta";
  if (httpStatus >= 300 && httpStatus < 400) return "sand";
  return "ink";
}

function ResponseViewer({
  status = "idle",
  response,
  error,
  errorDetails,
  testReport = null,
}) {
  const [activeTab, setActiveTab] = useState("body");

  const hasResponse =
    (status === "success" || status === "http-error") && Boolean(response);

  return (
    <Card tone="surface" className="overflow-hidden">
      {/* Top metadata bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-paper/70 border-b border-line">
        <div className="flex items-center gap-2.5">
          <Badge
            tone={
              status === "success"
                ? "terracotta"
                : status === "http-error" ||
                    status === "network-error" ||
                    status === "invalid-url" ||
                    status === "invalid-json"
                  ? "ink"
                  : status === "loading"
                    ? "sand"
                    : "surface"
            }
          >
            {status === "loading"
              ? "Loading"
              : status === "success"
                ? "Response"
                : status === "http-error"
                  ? "HTTP Error"
                  : status === "aborted"
                    ? "Cancelled"
                    : status === "network-error"
                      ? "Network / CORS"
                      : status === "invalid-url"
                        ? "Invalid URL"
                        : status === "invalid-json"
                          ? "Invalid JSON"
                          : "Response"}
          </Badge>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            {hasResponse
              ? response.contentType.split(";")[0] || "no content-type"
              : "Output Panel"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasResponse ? (
            <>
              <Badge tone={getStatusTone(response.status)}>
                {response.status} {response.statusText}
              </Badge>
              <Badge tone="neutral">{response.duration} ms</Badge>
              <Badge tone="neutral">{formatBytes(response.sizeBytes)}</Badge>
            </>
          ) : (
            <>
              <Badge tone="neutral">—</Badge>
              <Badge tone="neutral">0 ms</Badge>
              <Badge tone="neutral">0 B</Badge>
            </>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-5 flex flex-col gap-4">
        {status === "idle" && (
          <EmptyState
            icon={Radio}
            title="Ready to send a request"
            description="Enter an endpoint URL and click Send to inspect live HTTP status, headers, timing, and formatted response output."
          />
        )}

        {status === "loading" && (
          <div className="p-10 bg-paper/60 border border-dashed border-ink/20 rounded-[4px] flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-6 w-6 text-terracotta animate-spin" strokeWidth={2} />
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink">
              Awaiting response…
            </h3>
            <p className="text-xs text-muted">
              Executing browser fetch request. You can cancel anytime above.
            </p>
          </div>
        )}

        {status === "aborted" && (
          <EmptyState
            icon={Ban}
            title="Request cancelled"
            description={error || "The in-flight request was aborted via AbortController."}
          />
        )}

        {(status === "invalid-url" || status === "invalid-json") && (
          <div className="p-4 bg-terracotta-soft/60 border border-terracotta/60 rounded-[4px] flex items-start gap-3">
            <AlertOctagon className="h-4 w-4 text-ink shrink-0 mt-0.5" strokeWidth={2} />
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                {status === "invalid-url" ? "Invalid URL" : "Invalid JSON Body"}
              </h3>
              <p className="font-mono text-xs text-ink/85">{error}</p>
            </div>
          </div>
        )}

        {status === "network-error" && (
          <div className="p-5 bg-terracotta-soft/50 border border-terracotta/60 rounded-[4px] flex items-start gap-3">
            <WifiOff className="h-4 w-4 text-ink shrink-0 mt-0.5" strokeWidth={2} />
            <div className="flex flex-col gap-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                Could not reach server (Network / CORS Error)
              </h3>
              <p className="text-sm text-ink/85 leading-relaxed">{error}</p>
              {errorDetails && (
                <p className="font-mono text-[11px] text-muted bg-surface border border-line rounded-[3px] px-2.5 py-1 w-fit">
                  Details: {errorDetails}
                </p>
              )}
              <p className="font-mono text-[11px] text-muted">
                Tip: Public CORS-enabled endpoints like{" "}
                <code className="text-ink">https://jsonplaceholder.typicode.com/posts</code> or{" "}
                <code className="text-ink">https://api.github.com/users/octocat</code> work directly from the browser.
              </p>
            </div>
          </div>
        )}

        {hasResponse && (
          <>
            <div
              className="flex flex-wrap items-center gap-5 border-b border-line"
              role="tablist"
              aria-label="Response panel tabs"
            >
              {RESPONSE_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const count =
                  tab.id === "headers"
                    ? response.headers.length
                    : tab.id === "cookies"
                      ? response.cookies.length
                      : tab.id === "tests" && testReport?.total > 0
                        ? `${testReport.passed}/${testReport.total}`
                        : null;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative inline-flex items-center gap-1.5 pb-2.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                      isActive
                        ? "text-ink font-semibold"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {count !== null && (
                      <span className="px-1.5 rounded-full bg-paper border border-line text-[9px] text-muted">
                        {count}
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-terracotta rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>

            {activeTab === "body" && <ResponseBody response={response} />}
            {activeTab === "headers" && <ResponseHeaders headers={response.headers} />}
            {activeTab === "tests" && <TestResultsPanel testReport={testReport} />}
            {activeTab === "cookies" &&
              (response.cookies.length > 0 ? (
                <div className="p-4 bg-paper border border-line rounded-[4px] font-mono text-xs break-all">
                  {response.cookies.map((c, i) => (
                    <div key={i}>{c.raw}</div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-paper/60 border border-dashed border-ink/20 rounded-[4px] text-center text-sm text-muted">
                  No cookies readable from this response. Browsers hide{" "}
                  <code className="text-ink">Set-Cookie</code> headers on cross-origin requests.
                </div>
              ))}
          </>
        )}
      </div>
    </Card>
  );
}

export default ResponseViewer;
