import ParamsEditor from "./ParamsEditor";
import HeadersEditor from "./HeadersEditor";
import BodyEditor from "./BodyEditor";
import AuthEditor from "./AuthEditor";
import TestsEditor from "./TestsEditor";
import { methodSupportsBody, validateJsonBody } from "../../services/requestService";

const TABS = [
  { id: "params", label: "Params" },
  { id: "headers", label: "Headers" },
  { id: "body", label: "Body" },
  { id: "auth", label: "Authorization" },
  { id: "tests", label: "Tests" },
];

function RequestTabs({
  activeTab,
  onTabChange,
  method,
  params,
  onParamsChange,
  headers,
  onHeadersChange,
  body,
  onBodyChange,
  auth,
  onAuthChange,
  tests = "",
  onTestsChange,
  onRunTests,
  canRunTests = false,
}) {
  const activeParams = params.filter((p) => p.enabled && p.key.trim()).length;
  const activeHeaders = headers.filter((h) => h.enabled && h.key.trim()).length;
  const bodyInvalid =
    methodSupportsBody(method) &&
    body.trim().length > 0 &&
    !validateJsonBody(body).ok;
  const hasAuth = auth.type !== "none";
  const hasTests = tests.trim().length > 0;

  const getIndicator = (id) => {
    if (id === "params" && activeParams > 0) return `${activeParams}`;
    if (id === "headers" && activeHeaders > 0) return `${activeHeaders}`;
    if (id === "body" && bodyInvalid) return "!";
    if (id === "auth" && hasAuth) return "ON";
    if (id === "tests" && hasTests) return "•";
    return null;
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Minimal underline tab strip */}
      <div
        className="flex flex-wrap items-center gap-5 border-b border-line"
        role="tablist"
        aria-label="Request configuration tabs"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const badge = getIndicator(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`relative inline-flex items-center gap-1.5 pb-2.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                isActive
                  ? "text-ink font-semibold"
                  : "text-muted hover:text-ink"
              }`}
            >
              <span>{tab.label}</span>
              {badge && (
                <span
                  className={`px-1.5 py-0.2 rounded-full font-mono text-[9px] font-semibold ${
                    badge === "!"
                      ? "bg-terracotta text-ink"
                      : "bg-paper border border-line text-muted"
                  }`}
                >
                  {badge}
                </span>
              )}
              {isActive && (
                <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-terracotta rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Panel */}
      <div>
        {activeTab === "params" && (
          <ParamsEditor params={params} onChange={onParamsChange} />
        )}
        {activeTab === "headers" && (
          <HeadersEditor headers={headers} onChange={onHeadersChange} />
        )}
        {activeTab === "body" && (
          <BodyEditor method={method} body={body} onChange={onBodyChange} />
        )}
        {activeTab === "auth" && (
          <AuthEditor auth={auth} onChange={onAuthChange} />
        )}
        {activeTab === "tests" && (
          <TestsEditor
            tests={tests}
            onChange={onTestsChange}
            onRunTests={onRunTests}
            canRunTests={canRunTests}
          />
        )}
      </div>
    </div>
  );
}

export default RequestTabs;
