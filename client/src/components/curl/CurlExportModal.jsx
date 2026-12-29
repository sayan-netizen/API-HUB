import { useMemo, useState } from "react";
import { AlertTriangle, Check, Code2, Copy, X } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import { generateCurlCommand } from "../../services/curlGenerator";

function CurlExportModal({
  open,
  onClose,
  request,
  environment,
  secretValues,
}) {
  const [mode, setMode] = useState("preserve"); // preserve | resolve
  const [includeSecrets, setIncludeSecrets] = useState(false);
  const [copied, setCopied] = useState(false);

  const generated = useMemo(
    () =>
      generateCurlCommand(request || {}, {
        mode,
        environment,
        secretValues,
        includeSecrets,
      }),
    [request, mode, environment, secretValues, includeSecrets]
  );

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generated.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="curl-export-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-line rounded-[8px] shadow-[0_24px_60px_rgba(37,37,37,0.2)] p-6 flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-4 w-4 text-terracotta" strokeWidth={2} />
            <h3
              id="curl-export-title"
              className="font-display text-base font-bold uppercase tracking-tight text-ink"
            >
              Copy as cURL
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-muted hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Options */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex border border-line rounded-full p-0.5 bg-paper">
            {[
              { id: "preserve", label: "Preserve {{vars}}" },
              { id: "resolve", label: "Resolve Env" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors ${
                  mode === opt.id
                    ? "bg-terracotta text-ink font-semibold"
                    : "text-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 font-mono text-[11px] text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeSecrets}
              onChange={(e) => setIncludeSecrets(e.target.checked)}
              className="h-3.5 w-3.5 accent-terracotta cursor-pointer"
            />
            <span>Include sensitive credentials</span>
          </label>
        </div>

        {/* Security warnings */}
        {generated.warnings.length > 0 && (
          <div
            className={`p-3 border rounded-[6px] flex flex-col gap-1.5 ${
              includeSecrets
                ? "bg-terracotta-soft/70 border-terracotta"
                : "bg-sand-soft/60 border-sand"
            }`}
          >
            {generated.warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 text-xs font-mono text-ink">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Code display */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              Generated Command
            </span>
            {environment && mode === "resolve" && (
              <Badge tone="neutral">Env: {environment.name}</Badge>
            )}
          </div>
          <pre className="w-full p-4 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink leading-relaxed overflow-x-auto whitespace-pre">
            {generated.command}
          </pre>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button variant="surface" size="sm" pill onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" size="sm" pill onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Command
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default CurlExportModal;
