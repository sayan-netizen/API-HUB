import { useState } from "react";
import { Loader2, Send, Square } from "lucide-react";
import Card from "../ui/Card";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import RequestTabs from "./RequestTabs";

const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

const METHOD_COLOR = {
  GET: "text-ink bg-slate-soft border-slate",
  POST: "text-ink bg-terracotta-soft border-terracotta/70",
  PUT: "text-ink bg-sand-soft border-sand",
  PATCH: "text-ink bg-sand-soft border-sand",
  DELETE: "text-surface bg-ink border-ink",
};

/**
 * Minimal editorial HTTP request composer.
 */
function RequestBuilder({
  method,
  onMethodChange,
  url,
  onUrlChange,
  params,
  onParamsChange,
  headers,
  onHeadersChange,
  body,
  onBodyChange,
  auth,
  onAuthChange,
  tests,
  onTestsChange,
  onRunTests,
  canRunTests,
  requestName,
  isLoading,
  onSend,
  onCancel,
}) {
  const [activeTab, setActiveTab] = useState("params");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isLoading) onSend();
  };

  return (
    <Card tone="surface" className="overflow-hidden">
      {/* Top strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-paper/70 border-b border-line">
        <div className="flex items-center gap-2.5 min-w-0">
          <Badge tone="surface">Request</Badge>
          <span className="font-display text-sm font-semibold text-ink truncate">
            {requestName || "Untitled Request"}
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          Browser Fetch Engine
        </span>
      </div>

      <div className="p-5 flex flex-col gap-5">
        {/* Method + URL + Send/Cancel */}
        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-2.5">
          <div className="md:w-28 shrink-0">
            <select
              value={method}
              onChange={(e) => onMethodChange(e.target.value)}
              disabled={isLoading}
              aria-label="HTTP Method"
              className={`w-full h-10 px-3 border rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wider leading-none cursor-pointer focus:outline-none disabled:opacity-60 ${METHOD_COLOR[method] || "bg-paper border-line text-ink"}`}
            >
              {HTTP_METHODS.map((m) => (
                <option key={m} value={m} className="bg-surface text-ink">
                  {m}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://jsonplaceholder.typicode.com/posts"
            aria-label="Request URL"
            className="flex-1 min-w-0 h-10 px-3.5 bg-paper border border-line rounded-[4px] font-mono text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:bg-surface focus:border-ink/45 transition-colors"
          />

          {isLoading ? (
            <Button
              type="button"
              variant="danger"
              size="md"
              onClick={onCancel}
              className="md:w-28 h-10 shrink-0 font-mono text-xs uppercase tracking-wider"
            >
              <Square className="h-3 w-3 fill-ink" strokeWidth={2} />
              Cancel
            </Button>
          ) : (
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="md:w-28 h-10 shrink-0 font-mono text-xs uppercase tracking-wider"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={2} />
              Send
            </Button>
          )}
        </form>

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex items-center gap-2.5 px-3.5 py-2 bg-terracotta-soft/60 border border-terracotta/50 rounded-[4px] font-mono text-xs text-ink">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta" strokeWidth={2.25} />
            <span>Dispatching {method} request… Click Cancel to abort.</span>
          </div>
        )}

        {/* Tabs */}
        <RequestTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          method={method}
          params={params}
          onParamsChange={onParamsChange}
          headers={headers}
          onHeadersChange={onHeadersChange}
          body={body}
          onBodyChange={onBodyChange}
          auth={auth}
          onAuthChange={onAuthChange}
          tests={tests}
          onTestsChange={onTestsChange}
          onRunTests={onRunTests}
          canRunTests={canRunTests}
        />
      </div>
    </Card>
  );
}

export default RequestBuilder;
