import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  Download,
  Globe,
  Link2,
  Lock,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import MethodBadge from "../components/ui/MethodBadge";
import SectionHeader from "../components/ui/SectionHeader";
import EmptyState from "../components/ui/EmptyState";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import DocPreview from "../components/docs/DocPreview";
import { docService } from "../services/docService";
import { collectionService } from "../services/collectionService";
import { savedRequestService } from "../services/savedRequestService";
import { extractApiError } from "../services/api";
import {
  exportToJson,
  exportToMarkdown,
  exportToOpenApi,
  generateDocFromRequests,
} from "../utils/docExporters";

function downloadText(filename, content, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function DocsPage() {
  const [docs, setDocs] = useState([]);
  const [collections, setCollections] = useState([]);
  const [savedRequests, setSavedRequests] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [viewMode, setViewMode] = useState("editor"); // editor | preview
  const [showGenerator, setShowGenerator] = useState(false);
  const [genCollectionId, setGenCollectionId] = useState("");
  const [genTitle, setGenTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [docList, colList, reqList] = await Promise.all([
        docService.list(),
        collectionService.list({ sort: "alpha" }),
        savedRequestService.list({ sort: "updated" }),
      ]);
      setDocs(docList);
      setCollections(colList);
      setSavedRequests(reqList);
      if (docList.length > 0) {
        setSelectedId((prev) => prev || docList[0]._id);
        setDraft((prev) => prev || docList[0]);
      }
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const targetCol = collections.find((c) => c._id === genCollectionId);
      const sourceReqs = genCollectionId
        ? savedRequests.filter((r) => r.collectionId === genCollectionId)
        : savedRequests;

      const payload = generateDocFromRequests({
        title: genTitle.trim() || (targetCol ? `${targetCol.name} API` : "API Documentation"),
        description: targetCol?.description || "",
        baseUrl: "",
        sourceType: genCollectionId ? "collection" : "custom",
        collectionId: genCollectionId || null,
        requests: sourceReqs,
      });

      const created = await docService.create(payload);
      setDocs((prev) => [created, ...prev]);
      setSelectedId(created._id);
      setDraft(created);
      setShowGenerator(false);
      setGenTitle("");
      setViewMode("editor");
      setFeedback({
        type: "success",
        message: `Generated documentation with ${created.endpoints.length} endpoints.`,
      });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!draft?._id) return;
    setBusy(true);
    try {
      const updated = await docService.update(draft._id, {
        title: draft.title,
        version: draft.version,
        description: draft.description,
        baseUrl: draft.baseUrl,
        authInstructions: draft.authInstructions,
        endpoints: draft.endpoints,
      });
      setDocs((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
      setDraft(updated);
      setFeedback({ type: "success", message: "Documentation saved." });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await docService.remove(confirmDelete._id);
      const next = docs.filter((d) => d._id !== confirmDelete._id);
      setDocs(next);
      setSelectedId(next[0]?._id || null);
      setDraft(next[0] || null);
      setConfirmDelete(null);
      setFeedback({ type: "success", message: "Documentation deleted." });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleEnableShare = async () => {
    if (!draft?._id) return;
    setBusy(true);
    try {
      const share = await docService.enableShare(draft._id);
      const updated = { ...draft, isPublic: share.isPublic, shareToken: share.shareToken };
      setDraft(updated);
      setDocs((prev) => prev.map((d) => (d._id === draft._id ? updated : d)));
      setFeedback({ type: "success", message: "Public read-only share link enabled." });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeShare = async () => {
    if (!draft?._id) return;
    setBusy(true);
    try {
      await docService.revokeShare(draft._id);
      const updated = { ...draft, isPublic: false, shareToken: null };
      setDraft(updated);
      setDocs((prev) => prev.map((d) => (d._id === draft._id ? updated : d)));
      setFeedback({ type: "success", message: "Public share link revoked." });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const updateEndpoint = (idx, patch) => {
    setDraft((prev) => ({
      ...prev,
      endpoints: prev.endpoints.map((ep, i) => (i === idx ? { ...ep, ...patch } : ep)),
    }));
  };

  const moveEndpoint = (idx, dir) => {
    setDraft((prev) => {
      const arr = [...prev.endpoints];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return prev;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, endpoints: arr };
    });
  };

  const shareUrl = draft?.shareToken
    ? `${window.location.origin}/docs/share/${draft.shareToken}`
    : "";

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        index="DOCS"
        title="API Documentation"
        meta={`${docs.length} projects`}
        action={
          <Button
            variant={showGenerator ? "surface" : "primary"}
            size="sm"
            pill
            onClick={() => setShowGenerator((v) => !v)}
          >
            {showGenerator ? (
              <>
                <X className="h-3.5 w-3.5" />
                Close
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Generate Docs
              </>
            )}
          </Button>
        }
      />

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
            className="text-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Generator Panel */}
      {showGenerator && (
        <Card tone="surface" className="p-6">
          <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="flex flex-col gap-1.5">
              <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                Documentation Title
              </label>
              <input
                type="text"
                value={genTitle}
                onChange={(e) => setGenTitle(e.target.value)}
                placeholder="e.g. Commerce API Reference"
                className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                Source Collection
              </label>
              <select
                value={genCollectionId}
                onChange={(e) => setGenCollectionId(e.target.value)}
                className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none cursor-pointer"
              >
                <option value="">All Saved Requests</option>
                {collections.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit" variant="primary" size="sm" pill disabled={busy} className="h-9">
              Generate from Requests
            </Button>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="p-10 text-center font-mono text-xs uppercase tracking-widest text-muted border border-line rounded-[6px] bg-surface">
          Loading documentation projects…
        </div>
      ) : docs.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No documentation yet"
          description="Generate API documentation from any collection or your saved requests, then edit, preview, export, or share read-only links."
          action={
            <Button variant="primary" size="sm" pill onClick={() => setShowGenerator(true)}>
              <Plus className="h-3.5 w-3.5" />
              Generate Docs
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-5">
          {/* Project selector + toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-surface border border-line rounded-[6px]">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedId || ""}
                onChange={(e) => {
                  const found = docs.find((d) => d._id === e.target.value);
                  setSelectedId(found?._id || null);
                  setDraft(found || null);
                }}
                aria-label="Select documentation project"
                className="h-8 px-3 bg-paper border border-line rounded-full font-display text-xs font-semibold text-ink cursor-pointer"
              >
                {docs.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.title}
                  </option>
                ))}
              </select>

              <div className="inline-flex border border-line rounded-full p-0.5 bg-paper">
                {["editor", "preview"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setViewMode(m)}
                    className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                      viewMode === m
                        ? "bg-terracotta text-ink font-semibold"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {draft && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="surface"
                  size="sm"
                  pill
                  onClick={() => copyText(exportToMarkdown(draft), "md")}
                >
                  {copiedKey === "md" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  Markdown
                </Button>
                <Button
                  variant="surface"
                  size="sm"
                  pill
                  onClick={() =>
                    downloadText(
                      `${draft.title.toLowerCase().replace(/\s+/g, "-")}.md`,
                      exportToMarkdown(draft),
                      "text/markdown"
                    )
                  }
                >
                  <Download className="h-3 w-3" />
                  .md
                </Button>
                <Button
                  variant="surface"
                  size="sm"
                  pill
                  onClick={() =>
                    downloadText(
                      `${draft.title.toLowerCase().replace(/\s+/g, "-")}.json`,
                      exportToJson(draft),
                      "application/json"
                    )
                  }
                >
                  <Download className="h-3 w-3" />
                  JSON
                </Button>
                <Button
                  variant="surface"
                  size="sm"
                  pill
                  onClick={() =>
                    downloadText(
                      `${draft.title.toLowerCase().replace(/\s+/g, "-")}.openapi.json`,
                      JSON.stringify(exportToOpenApi(draft), null, 2),
                      "application/json"
                    )
                  }
                >
                  <Download className="h-3 w-3" />
                  OpenAPI 3.1
                </Button>
                <Button variant="primary" size="sm" pill onClick={handleSave} disabled={busy}>
                  {busy ? "Saving…" : "Save"}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  pill
                  onClick={() => setConfirmDelete(draft)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>

          {/* Sharing Settings Bar */}
          {draft && (
            <Card tone="paper" className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {draft.isPublic ? (
                  <Badge tone="terracotta">
                    <Globe className="h-3 w-3" />
                    Public Read-Only Link Active
                  </Badge>
                ) : (
                  <Badge tone="neutral">
                    <Lock className="h-3 w-3" />
                    Private
                  </Badge>
                )}
                {shareUrl && (
                  <span className="font-mono text-[11px] text-ink break-all">
                    {shareUrl}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {draft.isPublic ? (
                  <>
                    <Button
                      variant="surface"
                      size="sm"
                      pill
                      onClick={() => copyText(shareUrl, "share")}
                    >
                      {copiedKey === "share" ? <Check className="h-3 w-3" /> : <Link2 className="h-3 w-3" />}
                      Copy Link
                    </Button>
                    <Button variant="danger" size="sm" pill onClick={handleRevokeShare} disabled={busy}>
                      Revoke Access
                    </Button>
                  </>
                ) : (
                  <Button variant="surface" size="sm" pill onClick={handleEnableShare} disabled={busy}>
                    <Globe className="h-3 w-3" />
                    Enable Public Link
                  </Button>
                )}
              </div>
            </Card>
          )}

          {/* Editor or Preview */}
          {draft && viewMode === "preview" && <DocPreview doc={draft} />}

          {draft && viewMode === "editor" && (
            <div className="flex flex-col gap-5">
              {/* Overview fields */}
              <Card tone="surface" className="p-6 flex flex-col gap-4">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted pb-2 border-b border-line">
                  API Overview
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="font-mono text-[10px] uppercase text-muted">Title</label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-mono text-[10px] uppercase text-muted">Version</label>
                    <input
                      type="text"
                      value={draft.version}
                      onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                      className="h-9 px-3 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-mono text-[10px] uppercase text-muted">Base URL</label>
                    <input
                      type="text"
                      value={draft.baseUrl}
                      onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                      placeholder="https://api.example.com"
                      className="h-9 px-3 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-mono text-[10px] uppercase text-muted">
                    Description (Markdown supported)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="p-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-mono text-[10px] uppercase text-muted">
                    Authentication Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={draft.authInstructions}
                    onChange={(e) => setDraft({ ...draft, authInstructions: e.target.value })}
                    placeholder="Explain how callers authenticate (do not include real tokens)."
                    className="p-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none"
                  />
                </div>
              </Card>

              {/* Endpoint editors */}
              {(draft.endpoints || []).map((ep, idx) => (
                <Card key={ep.id} tone="surface" className="p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MethodBadge method={ep.method} />
                      <input
                        type="text"
                        value={ep.name}
                        onChange={(e) => updateEndpoint(idx, { name: e.target.value })}
                        className="font-display text-sm font-bold text-ink bg-transparent focus:outline-none focus:bg-paper px-1.5 py-0.5 rounded-[3px]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={ep.group}
                        onChange={(e) => updateEndpoint(idx, { group: e.target.value })}
                        placeholder="Group"
                        className="h-7 w-28 px-2 bg-paper border border-line rounded-[3px] font-mono text-[10px] text-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => moveEndpoint(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move up"
                        className="p-1 text-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveEndpoint(idx, 1)}
                        disabled={idx === draft.endpoints.length - 1}
                        aria-label="Move down"
                        className="p-1 text-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={ep.description}
                    onChange={(e) => updateEndpoint(idx, { description: e.target.value })}
                    placeholder="Endpoint description (Markdown supported)…"
                    className="p-3 bg-paper border border-line rounded-[4px] text-xs text-ink focus:outline-none"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="font-mono text-[10px] uppercase text-muted">
                        Request Body Example (JSON)
                      </label>
                      <textarea
                        rows={4}
                        value={ep.requestBodyExample}
                        onChange={(e) =>
                          updateEndpoint(idx, { requestBodyExample: e.target.value })
                        }
                        className="p-2.5 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="font-mono text-[10px] uppercase text-muted">
                        Response Example (manual or captured)
                      </label>
                      <textarea
                        rows={4}
                        value={ep.responseExample}
                        onChange={(e) =>
                          updateEndpoint(idx, { responseExample: e.target.value })
                        }
                        placeholder="Paste actual captured JSON response (never invented)."
                        className="p-2.5 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none"
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Documentation"
        description={`Permanently delete "${confirmDelete?.title}"? Any public share link will immediately stop working.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

export default DocsPage;
