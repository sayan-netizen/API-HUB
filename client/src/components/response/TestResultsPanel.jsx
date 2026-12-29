import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  XCircle,
} from "lucide-react";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";

function TestResultsPanel({ testReport }) {
  const [expanded, setExpanded] = useState({});

  if (!testReport || (testReport.ok && testReport.total === 0)) {
    return (
      <EmptyState
        icon={FlaskConical}
        title="No tests executed"
        description="Add assertions in the Tests tab above and send a request (or click Run Tests) to inspect pass/fail results."
        className="p-8"
      />
    );
  }

  if (!testReport.ok) {
    return (
      <div className="p-4 bg-terracotta-soft/70 border border-terracotta rounded-[6px] flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 text-ink shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-ink">
            Test Script Error
          </h4>
          <p className="font-mono text-xs text-ink/90">{testReport.error}</p>
        </div>
      </div>
    );
  }

  const toggleRow = (idx) => {
    setExpanded((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">Total: {testReport.total}</Badge>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border border-[#6e8c67] bg-[#dce8d8] font-mono text-[10px] font-semibold uppercase tracking-wider text-[#263d21]">
            <CheckCircle2 className="h-3 w-3" />
            Passed: {testReport.passed}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border border-[#c9624a] bg-[#f4d7cf] font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c1e12]">
            <XCircle className="h-3 w-3" />
            Failed: {testReport.failed}
          </span>
        </div>

        <Badge tone="neutral">{testReport.durationMs} ms</Badge>
      </div>

      {/* Individual Results */}
      <div className="flex flex-col gap-2">
        {testReport.results.map((item, idx) => {
          const isFailed = !item.passed;
          const isOpen = Boolean(expanded[idx]);

          return (
            <div
              key={`${item.name}-${idx}`}
              className={`border rounded-[4px] overflow-hidden ${
                item.passed
                  ? "border-[#b9ceb3] bg-[#f2f7f0]"
                  : "border-[#e0a394] bg-[#fbf1ee]"
              }`}
            >
              <button
                type="button"
                onClick={() => isFailed && toggleRow(idx)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left ${
                  isFailed ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.passed ? (
                    <CheckCircle2 className="h-4 w-4 text-[#3e6b36] shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#b84029] shrink-0" />
                  )}
                  <span className="font-mono text-xs text-ink truncate">
                    {item.name}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      item.passed ? "text-[#3e6b36]" : "text-[#b84029]"
                    }`}
                  >
                    {item.passed ? "PASS" : "FAIL"}
                  </span>
                  {isFailed &&
                    (isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-[#b84029]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-[#b84029]" />
                    ))}
                </div>
              </button>

              {isFailed && isOpen && (
                <div className="px-3.5 py-2.5 bg-surface border-t border-[#e0a394] font-mono text-xs text-[#732315]">
                  {item.error}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default TestResultsPanel;
