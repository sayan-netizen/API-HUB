import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  BookmarkPlus,
  Code2,
  CopyPlus,
  Folder,
  RotateCcw,
  SlidersHorizontal,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import RequestBuilder from "../components/request/RequestBuilder";
import ResponseViewer from "../components/response/ResponseViewer";
import RequestHistory from "../components/history/RequestHistory";
import CollectionTree from "../components/collections/CollectionTree";
import SaveRequestModal from "../components/collections/SaveRequestModal";
import CurlImportModal from "../components/curl/CurlImportModal";
import CurlExportModal from "../components/curl/CurlExportModal";
import SectionHeader from "../components/ui/SectionHeader";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useApiRequest } from "../hooks/useApiRequest";
import { useHistory } from "../context/HistoryContext";
import { useAuth } from "../context/AuthContext";
import { useEnvironments } from "../context/EnvironmentContext";
import { extractApiError } from "../services/api";
import { collectionService } from "../services/collectionService";
import { savedRequestService } from "../services/savedRequestService";
import { hasVariables, resolveRequestWithEnv } from "../utils/envInterpolation";
import { runApiTests } from "../services/testRunner";

const INITIAL_HEADERS = [
  { id: "h-accept", key: "Accept", value: "application/json", enabled: true },
];
const INITIAL_AUTH = {
  type: "none",
  bearerToken: "",
  basicUsername: "",
  basicPassword: "",
  apiKeyName: "X-API-Key",
  apiKeyValue: "",
  apiKeyIn: "header",
};

const QUICK_ENDPOINTS = [
  {
    label: "JSONPlaceholder Posts",
    method: "GET",
    url: "https://jsonplaceholder.typicode.com/posts/1",
  },
  {
    label: "JSONPlaceholder Users",
    method: "GET",
    url: "https://jsonplaceholder.typicode.com/users",
  },
  {
    label: "GitHub Octocat",
    method: "GET",
    url: "https://api.github.com/users/octocat",
  },
];

function serializeSnapshot({ name, method, url, params, headers, body, tests, collectionId }) {
  return JSON.stringify({
    name: name || "",
    method,
    url,
    params: (params || []).map((p) => ({ key: p.key, value: p.value, enabled: Boolean(p.enabled) })),
    headers: (headers || []).map((h) => ({ key: h.key, value: h.value, enabled: Boolean(h.enabled) })),
    body: body || "",
    tests: tests || "",
    collectionId: collectionId || null,
  });
}

function hydrateRows(rows = [], prefix = "row") {
  return rows.map((r, i) => ({
    id: r.id || `${prefix}-${Date.now()}-${i}`,
    key: r.key || "",
    value: r.value ?? "",
    enabled: r.enabled !== undefined ? Boolean(r.enabled) : true,
  }));
}

function RequestWorkspacePage() {
  const location = useLocation();
  const { history, addHistoryEntry, clearHistory } = useHistory();
  const { isAuthenticated } = useAuth();
  const {
    environments,
    activeEnvironmentId,
    activeEnvironment,
    activeSecrets,
    setActiveEnvironmentId,
  } = useEnvironments();

  // Sidebar collections & saved requests
  const [collections, setCollections] = useState([]);
  const [savedRequests, setSavedRequests] = useState([]);
  const [sideTab, setSideTab] = useState("collections");

  // Active request state
  const [savedId, setSavedId] = useState(null);
  const [collectionId, setCollectionId] = useState(null);
  const [requestName, setRequestName] = useState("Untitled Request");
  const [method, setMethod] = useState("GET");
  const [url, setUrl] = useState("https://jsonplaceholder.typicode.com/posts/1");
  const [params, setParams] = useState([]);
  const [headers, setHeaders] = useState(INITIAL_HEADERS);
  const [body, setBody] = useState("");
  const [tests, setTests] = useState("");
  const [testReport, setTestReport] = useState(null);
  const [auth, setAuth] = useState(INITIAL_AUTH);
  const [savedSnapshot, setSavedSnapshot] = useState(null);

  // Modal & feedback state
  const [saveModalMode, setSaveModalMode] = useState(null); // null | "save" | "save-as"
  const [curlImportOpen, setCurlImportOpen] = useState(false);
  const [curlExportOpen, setCurlExportOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const {
    status,
    isLoading,
    response,
    error,
    errorDetails,
    send,
    cancel,
    reset,
  } = useApiRequest({ onHistoryAdd: addHistoryEntry });

  const loadCollectionsAndRequests = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [cols, reqs] = await Promise.all([
        collectionService.list({ sort: "alpha" }),
        savedRequestService.list({ sort: "updated" }),
      ]);
      setCollections(cols);
      setSavedRequests(reqs);
    } catch {
      // Quietly ignore initial background load error if server is offline
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadCollectionsAndRequests();
  }, [loadCollectionsAndRequests]);

  const loadSavedRequestIntoBuilder = useCallback(
    (doc) => {
      reset();
      const hydratedParams = hydrateRows(doc.params || [], "p");
      const hydratedHeaders = hydrateRows(doc.headers || [], "h");
      const nextAuth = {
        ...INITIAL_AUTH,
        type: doc.auth?.type || "none",
        apiKeyName: doc.auth?.apiKeyName || "X-API-Key",
        apiKeyIn: doc.auth?.apiKeyIn || "header",
      };
      const nextColId = doc.collectionId || null;

      setSavedId(doc._id || null);
      setCollectionId(nextColId);
      setRequestName(doc.name || "Untitled Request");
      setMethod(doc.method || "GET");
      setUrl(doc.url || "");
      setParams(hydratedParams);
      setHeaders(hydratedHeaders);
      setBody(doc.body || "");
      setTests(doc.tests || "");
      setTestReport(null);
      setAuth(nextAuth);
      setSavedSnapshot(
        serializeSnapshot({
          name: doc.name,
          method: doc.method,
          url: doc.url,
          params: hydratedParams,
          headers: hydratedHeaders,
          body: doc.body || "",
          tests: doc.tests || "",
          collectionId: nextColId,
        })
      );
      setFeedback(null);
    },
    [reset]
  );

  // Handle route navigation state (savedRequest, history request, or target collectionId)
  useEffect(() => {
    if (location.state?.savedRequest) {
      loadSavedRequestIntoBuilder(location.state.savedRequest);
    } else if (location.state?.request) {
      const req = location.state.request;
      reset();
      setSavedId(null);
      setSavedSnapshot(null);
      setRequestName(req.name || "Restored Request");
      setMethod(req.method || "GET");
      setUrl(req.url || "");
    } else if (location.state?.collectionId) {
      setCollectionId(location.state.collectionId);
    }
  }, [location.state, loadSavedRequestIntoBuilder, reset]);

  const currentSnapshot = useMemo(
    () =>
      serializeSnapshot({
        name: requestName,
        method,
        url,
        params,
        headers,
        body,
        tests,
        collectionId,
      }),
    [requestName, method, url, params, headers, body, tests, collectionId]
  );

  const hasUnsavedChanges = Boolean(savedId && savedSnapshot && currentSnapshot !== savedSnapshot);

  const currentCollectionName = useMemo(() => {
    if (!collectionId) return null;
    return collections.find((c) => c._id === collectionId)?.name || null;
  }, [collectionId, collections]);

  const resolvedPreview = useMemo(
    () =>
      resolveRequestWithEnv(
        { url, params, headers, body, auth },
        activeEnvironment,
        activeSecrets
      ),
    [url, params, headers, body, auth, activeEnvironment, activeSecrets]
  );

  const urlUsesVariables = hasVariables(url);

  const handleSend = async () => {
    setFeedback(null);
    setTestReport(null);
    if (resolvedPreview.unresolved.length > 0) {
      setFeedback({
        type: "error",
        message: `Undefined or disabled environment variable(s): ${resolvedPreview.unresolved
          .map((v) => `{{${v}}}`)
          .join(", ")}. Select an environment or enable them in Environments.`,
      });
      return;
    }

    const result = await send({
      method,
      url: resolvedPreview.url,
      params: resolvedPreview.params,
      headers: resolvedPreview.headers,
      body: resolvedPreview.body,
      auth: resolvedPreview.auth,
      name: requestName,
    });

    if (
      tests.trim() &&
      result?.response &&
      (result.outcome === "success" || result.outcome === "http-error")
    ) {
      setTestReport(runApiTests(tests, result.response));
    }
  };

  const handleRunTests = () => {
    if (!response) return;
    setTestReport(runApiTests(tests, response));
  };

  const handleRestoreHistory = (entry) => {
    setSavedId(null);
    setSavedSnapshot(null);
    setRequestName(entry.name || "Restored Request");
    setMethod(entry.method);
    setUrl(entry.url);
  };

  const handleReset = () => {
    reset();
    setSavedId(null);
    setCollectionId(null);
    setSavedSnapshot(null);
    setFeedback(null);
    setRequestName("Untitled Request");
    setMethod("GET");
    setUrl("");
    setParams([]);
    setHeaders(INITIAL_HEADERS);
    setBody("");
    setTests("");
    setTestReport(null);
    setAuth(INITIAL_AUTH);
  };

  const handleSaveClick = async () => {
    setFeedback(null);
    if (!url.trim()) {
      setFeedback({ type: "error", message: "Enter a URL before saving." });
      return;
    }

    if (savedId) {
      // Update existing saved request in place
      setIsSaving(true);
      try {
        const updated = await savedRequestService.update(savedId, {
          name: requestName || `${method} Request`,
          method,
          url,
          params,
          headers,
          body,
          tests,
          auth,
          collectionId,
        });
        setSavedRequests((prev) =>
          prev.map((r) => (r._id === updated._id ? updated : r))
        );
        setSavedSnapshot(currentSnapshot);
        setFeedback({ type: "success", message: `Updated "${updated.name}".` });
      } catch (err) {
        setFeedback({ type: "error", message: extractApiError(err) });
      } finally {
        setIsSaving(false);
      }
      return;
    }

    setSaveModalMode("save");
  };

  const handleModalSubmit = async ({ name, collectionId: targetColId }) => {
    setIsSaving(true);
    try {
      const created = await savedRequestService.create({
        name,
        method,
        url,
        params,
        headers,
        body,
        tests,
        auth,
        collectionId: targetColId,
      });
      setSavedRequests((prev) => [created, ...prev]);
      setSavedId(created._id);
      setRequestName(created.name);
      setCollectionId(created.collectionId || null);
      setSavedSnapshot(
        serializeSnapshot({
          name: created.name,
          method,
          url,
          params,
          headers,
          body,
          tests,
          collectionId: created.collectionId || null,
        })
      );
      setSaveModalMode(null);
      setFeedback({ type: "success", message: `Saved "${created.name}".` });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCurlImport = (imported) => {
    reset();
    setSavedId(null);
    setSavedSnapshot(null);
    setRequestName(`Imported ${imported.method}`);
    setMethod(imported.method === "HEAD" ? "GET" : imported.method);
    setUrl(imported.url || "");
    setParams(imported.params || []);
    setHeaders(imported.headers || []);
    setBody(imported.body || "");
    setAuth({ ...INITIAL_AUTH, ...(imported.auth || {}) });
    setFeedback({
      type: "success",
      message: "cURL command imported into request builder (not auto-executed).",
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        index="WORKSPACE"
        title="API Request Desk"
        meta={savedId ? "Saved Request" : "Draft"}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {/* Environment Selector */}
            <div className="inline-flex items-center gap-1.5 h-8 px-2.5 bg-surface border border-line rounded-full">
              <SlidersHorizontal className="h-3 w-3 text-terracotta shrink-0" />
              <select
                value={activeEnvironmentId || ""}
                onChange={(e) => setActiveEnvironmentId(e.target.value || null)}
                aria-label="Active environment"
                className="bg-transparent font-mono text-[10px] uppercase tracking-wider text-ink cursor-pointer focus:outline-none max-w-[140px]"
              >
                <option value="">No Environment</option>
                {environments.map((env) => (
                  <option key={env._id} value={env._id}>
                    {env.name}
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant="primary"
              size="sm"
              pill
              onClick={handleSaveClick}
              disabled={isLoading || isSaving}
            >
              <BookmarkPlus className="h-3.5 w-3.5" strokeWidth={2} />
              {isSaving ? "Saving…" : savedId ? "Save" : "Save Request"}
            </Button>
            <Button
              variant="surface"
              size="sm"
              pill
              onClick={() => setSaveModalMode("save-as")}
              disabled={isLoading || isSaving || !url.trim()}
            >
              <CopyPlus className="h-3.5 w-3.5" strokeWidth={2} />
              Save As
            </Button>
            <Button
              variant="surface"
              size="sm"
              pill
              onClick={() => setCurlImportOpen(true)}
              disabled={isLoading}
            >
              <Terminal className="h-3.5 w-3.5" strokeWidth={2} />
              Import cURL
            </Button>
            <Button
              variant="surface"
              size="sm"
              pill
              onClick={() => setCurlExportOpen(true)}
              disabled={!url.trim()}
            >
              <Code2 className="h-3.5 w-3.5" strokeWidth={2} />
              cURL
            </Button>
            <Button
              variant="surface"
              size="sm"
              pill
              onClick={handleReset}
              disabled={isLoading}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
              New
            </Button>
          </div>
        }
      />

      {/* Current collection + unsaved changes strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {currentCollectionName && (
            <Badge tone="sand">
              <Folder className="h-3 w-3" />
              {currentCollectionName}
            </Badge>
          )}
          <span className="font-display text-sm font-semibold text-ink">
            {requestName}
          </span>
          {hasUnsavedChanges && (
            <Badge tone="terracotta">Unsaved Changes</Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            <Zap className="h-3 w-3 text-terracotta" strokeWidth={2} />
            Try:
          </span>
          {QUICK_ENDPOINTS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => {
                setSavedId(null);
                setSavedSnapshot(null);
                setRequestName(preset.label);
                setMethod(preset.method);
                setUrl(preset.url);
              }}
              className="px-2.5 py-1 bg-surface border border-line rounded-full font-mono text-[10px] uppercase tracking-wider text-ink hover:border-terracotta hover:bg-terracotta-soft/40 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {urlUsesVariables && (
        <div
          className={`px-4 py-2 border rounded-[6px] font-mono text-[11px] flex flex-wrap items-center gap-2 ${
            resolvedPreview.unresolved.length > 0
              ? "bg-terracotta-soft/55 border-terracotta/70 text-ink"
              : "bg-paper border-line text-muted"
          }`}
        >
          <span className="uppercase tracking-wider font-semibold text-ink">
            Resolved URL:
          </span>
          <span className="break-all">{resolvedPreview.url}</span>
          {resolvedPreview.unresolved.length > 0 && (
            <Badge tone="solidTerracotta" className="ml-auto">
              Unresolved: {resolvedPreview.unresolved.join(", ")}
            </Badge>
          )}
        </div>
      )}

      {feedback && (
        <div
          className={`px-4 py-2.5 border rounded-[6px] text-xs font-mono flex items-center justify-between gap-2 ${
            feedback.type === "error"
              ? "bg-terracotta-soft/70 border-terracotta text-ink"
              : "bg-slate-soft/60 border-slate text-ink"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss feedback"
            className="text-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_290px] gap-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          <RequestBuilder
            method={method}
            onMethodChange={setMethod}
            url={url}
            onUrlChange={setUrl}
            params={params}
            onParamsChange={setParams}
            headers={headers}
            onHeadersChange={setHeaders}
            body={body}
            onBodyChange={setBody}
            auth={auth}
            onAuthChange={setAuth}
            tests={tests}
            onTestsChange={setTests}
            onRunTests={handleRunTests}
            canRunTests={Boolean(response) && (status === "success" || status === "http-error")}
            requestName={requestName}
            isLoading={isLoading}
            onSend={handleSend}
            onCancel={cancel}
          />

          <ResponseViewer
            status={status}
            response={response}
            error={error}
            errorDetails={errorDetails}
            testReport={testReport}
          />
        </div>

        {/* Right Side Panel: Collections Tree / Session History */}
        <Card tone="surface" className="p-4 xl:sticky xl:top-24 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-paper border border-line rounded-full">
            {[
              { id: "collections", label: "Collections" },
              { id: "history", label: "History" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSideTab(tab.id)}
                className={`py-1 rounded-full font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors ${
                  sideTab === tab.id
                    ? "bg-terracotta text-ink font-semibold"
                    : "text-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {sideTab === "collections" ? (
            <CollectionTree
              collections={collections}
              requests={savedRequests}
              activeRequestId={savedId}
              onSelectRequest={loadSavedRequestIntoBuilder}
            />
          ) : (
            <RequestHistory
              entries={history.slice(0, 12)}
              onSelect={handleRestoreHistory}
              onClear={clearHistory}
              title="Session History"
            />
          )}
        </Card>
      </div>

      <SaveRequestModal
        open={Boolean(saveModalMode)}
        mode={saveModalMode || "save"}
        defaultName={
          saveModalMode === "save-as"
            ? `${requestName} (Copy)`
            : requestName === "Untitled Request"
              ? ""
              : requestName
        }
        defaultCollectionId={collectionId || ""}
        method={method}
        url={url}
        collections={collections}
        busy={isSaving}
        onSubmit={handleModalSubmit}
        onClose={() => setSaveModalMode(null)}
      />

      <CurlImportModal
        open={curlImportOpen}
        onClose={() => setCurlImportOpen(false)}
        onImport={handleCurlImport}
      />

      <CurlExportModal
        open={curlExportOpen}
        onClose={() => setCurlExportOpen(false)}
        request={{ method, url, params, headers, body, auth }}
        environment={activeEnvironment}
        secretValues={activeSecrets}
      />
    </div>
  );
}

export default RequestWorkspacePage;
