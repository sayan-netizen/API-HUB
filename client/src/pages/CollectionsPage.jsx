import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import {
  ArrowUpRight,
  FolderKanban,
  FolderPlus,
  Pencil,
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
import { extractApiError } from "../services/api";
import { collectionService } from "../services/collectionService";

function CollectionsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { searchQuery = "", setSearchQuery } = useOutletContext() || {};

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("updated");
  const [feedback, setFeedback] = useState(null);
  const [showForm, setShowForm] = useState(Boolean(location.state?.openNewForm));
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadCollections = useCallback(async () => {
    setLoading(true);
    try {
      const data = await collectionService.list({
        search: searchQuery.trim() || undefined,
        sort,
      });
      setItems(data);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sort]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setEditingId(null);
    setShowForm(false);
  };

  const handleEditStart = (e, col) => {
    e.stopPropagation();
    setEditingId(col._id);
    setName(col.name);
    setDescription(col.description || "");
    setShowForm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await collectionService.remove(confirmDelete._id);
      setItems((prev) => prev.filter((item) => item._id !== confirmDelete._id));
      setFeedback({
        type: "success",
        message: `Deleted collection "${confirmDelete.name}".`,
      });
      setConfirmDelete(null);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);

    try {
      if (editingId) {
        const updated = await collectionService.update(editingId, {
          name: name.trim(),
          description: description.trim(),
        });
        setItems((prev) =>
          prev.map((c) => (c._id === editingId ? { ...c, ...updated } : c))
        );
        setFeedback({
          type: "success",
          message: `Updated collection "${updated.name}".`,
        });
      } else {
        const created = await collectionService.create({
          name: name.trim(),
          description: description.trim(),
        });
        setItems((prev) => [created, ...prev]);
        setFeedback({
          type: "success",
          message: `Created collection "${created.name}".`,
        });
      }
      resetForm();
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        index="LIBRARY"
        title="Collections"
        meta={`${items.length} folders`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort collections"
              className="h-8 px-3 bg-surface border border-line rounded-full font-mono text-[10px] uppercase tracking-wider text-ink cursor-pointer focus:outline-none"
            >
              <option value="updated">Recently Updated</option>
              <option value="alpha">Alphabetical</option>
            </select>

            <Button
              variant={showForm ? "surface" : "primary"}
              size="sm"
              pill
              onClick={() => (showForm ? resetForm() : setShowForm(true))}
            >
              {showForm ? (
                <>
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                  Close
                </>
              ) : (
                <>
                  <FolderPlus className="h-3.5 w-3.5" strokeWidth={2} />
                  New Collection
                </>
              )}
            </Button>
          </div>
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
            aria-label="Dismiss message"
            className="text-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showForm && (
        <Card tone="surface" className="p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                {editingId ? "Edit Collection" : "Create Collection"}
              </h3>
              <Badge tone="neutral">MongoDB</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="collection-name"
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
                >
                  Name
                </label>
                <input
                  id="collection-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Orders Service"
                  autoFocus
                  className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="collection-desc"
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
                >
                  Description
                </label>
                <input
                  id="collection-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Endpoints grouped in this folder"
                  className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="surface" size="sm" pill onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" pill disabled={busy}>
                {busy
                  ? "Saving…"
                  : editingId
                    ? "Save Changes"
                    : "Create Collection"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="p-10 text-center font-mono text-xs uppercase tracking-widest text-muted border border-line rounded-[6px] bg-surface">
          Loading collections…
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((col, idx) => (
            <Card
              key={col._id}
              tone="surface"
              interactive
              onClick={() => navigate(`/collections/${col._id}`)}
              className="group p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center border border-terracotta/50 bg-terracotta-soft rounded-[4px]">
                    <FolderKanban className="h-4 w-4 text-ink" strokeWidth={1.75} />
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <Badge tone="neutral" className="mr-1">
                    {col.requestCount ?? 0} requests
                  </Badge>
                  <button
                    type="button"
                    onClick={(e) => handleEditStart(e, col)}
                    aria-label={`Edit ${col.name}`}
                    className="p-1.5 rounded-[4px] text-muted hover:text-ink hover:bg-paper cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDelete(col);
                    }}
                    aria-label={`Delete ${col.name}`}
                    className="p-1.5 rounded-[4px] text-muted hover:text-ink hover:bg-terracotta-soft cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                  <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-terracotta transition-colors ml-1" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <h3 className="font-display text-xl font-bold uppercase tracking-tight text-ink">
                  {col.name}
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  {col.description || "No description provided."}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
                <div className="flex flex-wrap gap-1.5">
                  {(col.methods && col.methods.length > 0 ? col.methods : []).map(
                    (m) => (
                      <MethodBadge key={m} method={m} className="min-w-0 px-2" />
                    )
                  )}
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Updated {new Date(col.updatedAt).toLocaleDateString()}
                </span>
              </div>
            </Card>
          ))}
        </div>
      ) : searchQuery.trim() ? (
        <EmptyState
          title="No search results"
          description={`No collection matched "${searchQuery}".`}
          action={
            <Button variant="surface" size="sm" pill onClick={() => setSearchQuery?.("")}>
              Clear Search
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="No collections yet"
          description="Create your first collection to organize API endpoints cleanly."
          action={
            <Button variant="primary" size="sm" pill onClick={() => setShowForm(true)}>
              <FolderPlus className="h-3.5 w-3.5" />
              Create Collection
            </Button>
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Collection"
        description={`Delete "${confirmDelete?.name}"? Any saved requests inside will be preserved as Uncategorized.`}
        confirmLabel="Delete Collection"
        busy={busy}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

export default CollectionsPage;
