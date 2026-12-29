import { useEffect, useState } from "react";
import { X } from "lucide-react";
import Button from "../ui/Button";
import MethodBadge from "../ui/MethodBadge";

/**
 * Modal for saving a new request or Save As copy into a chosen collection.
 */
function SaveRequestModal({
  open,
  mode = "save",
  defaultName = "",
  defaultCollectionId = "",
  method = "GET",
  url = "",
  collections = [],
  busy = false,
  onSubmit,
  onClose,
}) {
  const [name, setName] = useState(defaultName);
  const [collectionId, setCollectionId] = useState(defaultCollectionId || "");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open) {
      setName(defaultName || "");
      setCollectionId(defaultCollectionId || "");
      setError(null);
    }
  }, [open, defaultName, defaultCollectionId]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a name for this request.");
      return;
    }
    onSubmit({ name: name.trim(), collectionId: collectionId || null });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-request-title"
    >
      <div className="w-full max-w-md bg-surface border border-line rounded-[8px] shadow-[0_20px_50px_rgba(37,37,37,0.18)] p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
            <h3
              id="save-request-title"
              className="font-display text-base font-bold uppercase tracking-tight text-ink"
            >
              {mode === "save-as" ? "Save Request As" : "Save Request"}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="text-muted hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 p-2.5 bg-paper border border-line rounded-[4px]">
            <MethodBadge method={method} className="min-w-[48px] text-[10px]" />
            <span className="font-mono text-xs text-muted truncate">{url}</span>
          </div>

          {error && (
            <p className="px-3 py-2 bg-terracotta-soft/70 border border-terracotta rounded-[4px] font-mono text-xs text-ink">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="save-req-name"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Request Name
            </label>
            <input
              id="save-req-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. List Active Users"
              autoFocus
              className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none focus:bg-surface focus:border-ink/45"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="save-req-collection"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Collection
            </label>
            <select
              id="save-req-collection"
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none focus:bg-surface focus:border-ink/45 cursor-pointer"
            >
              <option value="">Uncategorized</option>
              {collections.map((col) => (
                <option key={col._id} value={col._id}>
                  {col.name}
                </option>
              ))}
            </select>
          </div>

          <p className="font-mono text-[10px] text-muted">
            Note: Plaintext auth tokens, API keys, and sensitive headers are excluded when saving.
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="surface" size="sm" pill onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" pill disabled={busy}>
              {busy ? "Saving…" : mode === "save-as" ? "Save Copy" : "Save"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SaveRequestModal;
