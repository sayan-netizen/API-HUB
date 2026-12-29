import { Plus, Trash2 } from "lucide-react";
import Button from "../ui/Button";

function createHeaderRow() {
  return {
    id: `hdr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    key: "",
    value: "",
    enabled: true,
  };
}

function HeadersEditor({ headers, onChange }) {
  const handleAdd = () => onChange([...headers, createHeaderRow()]);
  const handleUpdate = (id, field, val) =>
    onChange(headers.map((row) => (row.id === id ? { ...row, [field]: val } : row)));
  const handleRemove = (id) => onChange(headers.filter((row) => row.id !== id));

  const activeCount = headers.filter((r) => r.enabled && r.key.trim()).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          Request Headers ({activeCount} active)
        </span>
        <Button variant="surface" size="sm" onClick={handleAdd}>
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Add Header
        </Button>
      </div>

      {headers.length === 0 ? (
        <div className="p-5 bg-paper/60 border border-dashed border-ink/20 rounded-[4px] text-center">
          <p className="text-xs text-muted">
            No custom headers configured. Click Add Header to attach HTTP headers.
          </p>
        </div>
      ) : (
        <div className="w-full overflow-x-auto border border-line rounded-[4px] bg-surface">
          <table className="w-full min-w-[440px] text-left border-collapse">
            <thead>
              <tr className="bg-paper/70 border-b border-line font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                <th className="w-10 px-2.5 py-2 border-r border-line text-center">On</th>
                <th className="px-2.5 py-2 border-r border-line">Header Name</th>
                <th className="px-2.5 py-2 border-r border-line">Value</th>
                <th className="w-11 px-2 py-2 text-center">Del</th>
              </tr>
            </thead>
            <tbody>
              {headers.map((row) => (
                <tr key={row.id} className="border-b border-line/70 last:border-b-0">
                  <td className="px-2.5 py-2 border-r border-line/70 text-center">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(e) => handleUpdate(row.id, "enabled", e.target.checked)}
                      aria-label={`Enable header ${row.key || "row"}`}
                      className="h-3.5 w-3.5 accent-terracotta cursor-pointer"
                    />
                  </td>
                  <td className="px-2 py-1.5 border-r border-line/70">
                    <input
                      type="text"
                      value={row.key}
                      onChange={(e) => handleUpdate(row.id, "key", e.target.value)}
                      placeholder="e.g. X-Custom-Header"
                      className="w-full px-2 py-1 bg-transparent font-mono text-xs text-ink placeholder:text-muted/50 focus:outline-none focus:bg-paper rounded-[2px]"
                    />
                  </td>
                  <td className="px-2 py-1.5 border-r border-line/70">
                    <input
                      type="text"
                      value={row.value}
                      onChange={(e) => handleUpdate(row.id, "value", e.target.value)}
                      placeholder="value"
                      className="w-full px-2 py-1 bg-transparent font-mono text-xs text-ink placeholder:text-muted/50 focus:outline-none focus:bg-paper rounded-[2px]"
                    />
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => handleRemove(row.id)}
                      aria-label={`Remove header ${row.key || "row"}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] text-muted hover:text-ink hover:bg-terracotta-soft cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="font-mono text-[10px] text-muted">
        Sensitive headers are never persisted to localStorage or request history.
      </p>
    </div>
  );
}

export default HeadersEditor;
