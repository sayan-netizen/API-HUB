import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  FolderInput,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import MethodBadge from "../components/ui/MethodBadge";
import EmptyState from "../components/ui/EmptyState";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { collectionService } from "../services/collectionService";
import { savedRequestService } from "../services/savedRequestService";
import { extractApiError } from "../services/api";

const METHOD_FILTERS = ["ALL", "GET", "POST", "PUT", "PATCH", "DELETE"];

function CollectionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [collection, setCollection] = useState(null);
  const [allCollections, setAllCollections] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Filters & sorting
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [sort, setSort] = useState("updated");

  // Inline collection edit
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");

  // Move request modal state
  const [movingReq, setMovingReq] = useState(null);
  const [moveTargetId, setMoveTargetId] = useState("");

  // Confirmation dialogs
  const [confirmDeleteCol, setConfirmDeleteCol] = useState(false);
  const [confirmDeleteReq, setConfirmDeleteReq] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [colDetail, cols] = await Promise.all([
        collectionService.getById(id),
        collectionService.list({ sort: "alpha" }),
      ]);
      setCollection(colDetail);
      setEditName(colDetail.name);
      setEditDesc(colDetail.description || "");
      setRequests(colDetail.requests || []);
      setAllCollections(cols);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!movingReq || busy) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMovingReq(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [movingReq, busy]);

  const handleSaveCollection = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setBusy(true);
    try {
      const updated = await collectionService.update(id, {
        name: editName.trim(),
        description: editDesc.trim(),
      });
      setCollection((prev) => ({ ...prev, ...updated }));
      setEditing(false);
      setFeedback({ type: "success", message: "Collection updated." });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCollection = async () => {
    setBusy(true);
    try {
      await collectionService.remove(id);
      navigate("/collections", { replace: true });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
      setConfirmDeleteCol(false);
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async (req) => {
    try {
      const copy = await savedRequestService.duplicate(req._id);
      setRequests((prev) => [copy, ...prev]);
      setFeedback({ type: "success", message: `Duplicated "${req.name}".` });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    }
  };

  const handleMoveSubmit = async (e) => {
    e.preventDefault();
    if (!movingReq) return;
    setBusy(true);
    try {
      await savedRequestService.move(movingReq._id, moveTargetId || null);
      if (moveTargetId !== id) {
        setRequests((prev) => prev.filter((r) => r._id !== movingReq._id));
      }
      setFeedback({
        type: "success",
        message: `Moved "${movingReq.name}" successfully.`,
      });
      setMovingReq(null);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRequest = async () => {
    if (!confirmDeleteReq) return;
    setBusy(true);
    try {
      await savedRequestService.remove(confirmDeleteReq._id);
      setRequests((prev) => prev.filter((r) => r._id !== confirmDeleteReq._id));
      setFeedback({
        type: "success",
        message: `Deleted "${confirmDeleteReq.name}".`,
      });
      setConfirmDeleteReq(null);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const filteredRequests = requests
    .filter((req) => {
      const matchMethod = methodFilter === "ALL" || req.method === methodFilter;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        req.name.toLowerCase().includes(q) ||
        req.url.toLowerCase().includes(q);
      return matchMethod && matchQuery;
    })
    .sort((a, b) => {
      if (sort === "alpha") return a.name.localeCompare(b.name);
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

  if (loading) {
    return (
      <div className="p-12 text-center font-mono text-xs uppercase tracking-widest text-muted border border-line rounded-[6px] bg-surface">
        Loading collection…
      </div>
    );
  }

  if (!collection) {
    return (
      <EmptyState
        title="Collection not found"
        description={feedback?.message || "This collection may have been deleted or belongs to another account."}
        action={
          <Link to="/collections">
            <Button variant="primary" size="sm" pill>
              Back to Collections
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb */}
      <Link
        to="/collections"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted hover:text-ink w-fit"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Collections
      </Link>

      {/* Collection Header Card */}
      <Card tone="surface" className="p-6 flex flex-col gap-4">
        {editing ? (
          <form onSubmit={handleSaveCollection} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Collection Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none focus:border-ink/45"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Description
                </label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none focus:border-ink/45"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="surface" size="sm" pill onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" pill disabled={busy}>
                Save Settings
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">{requests.length} requests</Badge>
                {collection.createdAt && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Created {new Date(collection.createdAt).toLocaleDateString()}
                  </span>
                )}
                {collection.updatedAt && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    · Updated {new Date(collection.updatedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-ink">
                {collection.name}
              </h1>
              <p className="text-sm text-muted max-w-2xl">
                {collection.description || "No description provided for this collection."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="primary"
                size="sm"
                pill
                onClick={() =>
                  navigate("/workspace", { state: { collectionId: collection._id } })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                New Request
              </Button>
              <Button variant="surface" size="sm" pill onClick={() => setEditing(true)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button
                variant="danger"
                size="sm"
                pill
                onClick={() => setConfirmDeleteCol(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </div>
        )}
      </Card>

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

      {/* Search, Method Filter & Sort Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search requests by name or URL…"
            className="w-full h-9 pl-9 pr-3 bg-surface border border-line rounded-full text-xs font-mono text-ink placeholder:text-muted/60 focus:outline-none focus:border-ink/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {METHOD_FILTERS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethodFilter(m)}
                className={`px-2.5 py-1 rounded-full border font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                  methodFilter === m
                    ? "bg-terracotta text-ink border-terracotta font-semibold"
                    : "bg-surface text-muted border-line hover:text-ink"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort requests"
            className="h-8 px-3 bg-surface border border-line rounded-full font-mono text-[10px] uppercase tracking-wider text-ink cursor-pointer focus:outline-none"
          >
            <option value="updated">Recently Updated</option>
            <option value="alpha">Alphabetical</option>
          </select>
        </div>
      </div>

      {/* Saved Requests List */}
      {requests.length === 0 ? (
        <EmptyState
          title="Empty collection"
          description="Save a request into this collection or create a new one in the workspace."
          action={
            <Button
              variant="primary"
              size="sm"
              pill
              onClick={() =>
                navigate("/workspace", { state: { collectionId: collection._id } })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              New Request
            </Button>
          }
        />
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          title="No matching requests"
          description="Adjust your search query or method filter."
          action={
            <Button
              variant="surface"
              size="sm"
              pill
              onClick={() => {
                setSearch("");
                setMethodFilter("ALL");
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {filteredRequests.map((req) => (
            <div
              key={req._id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-surface border border-line rounded-[6px] hover:border-ink/35 transition-colors"
            >
              <button
                type="button"
                onClick={() =>
                  navigate("/workspace", { state: { savedRequest: req } })
                }
                className="flex items-start sm:items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <MethodBadge method={req.method} className="mt-0.5 sm:mt-0" />
                <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4">
                  <span className="font-display text-sm font-semibold text-ink truncate sm:max-w-[200px]">
                    {req.name}
                  </span>
                  <span className="font-mono text-xs text-muted truncate">
                    {req.url}
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0 pl-[66px] sm:pl-0">
                <button
                  type="button"
                  onClick={() => handleDuplicate(req)}
                  title="Duplicate request"
                  aria-label={`Duplicate ${req.name}`}
                  className="p-1.5 rounded-[4px] text-muted hover:text-ink hover:bg-paper cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMovingReq(req);
                    setMoveTargetId(req.collectionId || "");
                  }}
                  title="Move to collection"
                  aria-label={`Move ${req.name}`}
                  className="p-1.5 rounded-[4px] text-muted hover:text-ink hover:bg-paper cursor-pointer"
                >
                  <FolderInput className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteReq(req)}
                  title="Delete request"
                  aria-label={`Delete ${req.name}`}
                  className="p-1.5 rounded-[4px] text-muted hover:text-ink hover:bg-terracotta-soft cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Move Request Modal */}
      {movingReq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-surface border border-line rounded-[8px] shadow-[0_20px_50px_rgba(37,37,37,0.18)] p-6">
            <form onSubmit={handleMoveSubmit} className="flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-line">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                  Move Request
                </h3>
                <button
                  type="button"
                  onClick={() => setMovingReq(null)}
                  className="text-muted hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-muted">
                Move <strong className="text-ink">{movingReq.name}</strong> to another collection:
              </p>
              <select
                value={moveTargetId}
                onChange={(e) => setMoveTargetId(e.target.value)}
                className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none cursor-pointer"
              >
                <option value="">Uncategorized</option>
                {allCollections.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <Button variant="surface" size="sm" pill onClick={() => setMovingReq(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" pill disabled={busy}>
                  Move
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmDeleteCol}
        title="Delete Collection"
        description={`Delete "${collection.name}"? Saved requests inside will be preserved as Uncategorized.`}
        confirmLabel="Delete Collection"
        busy={busy}
        onConfirm={handleDeleteCollection}
        onCancel={() => setConfirmDeleteCol(false)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteReq)}
        title="Delete Saved Request"
        description={`Permanently delete "${confirmDeleteReq?.name}"?`}
        confirmLabel="Delete Request"
        busy={busy}
        onConfirm={handleDeleteRequest}
        onCancel={() => setConfirmDeleteReq(null)}
      />
    </div>
  );
}

export default CollectionDetailPage;
