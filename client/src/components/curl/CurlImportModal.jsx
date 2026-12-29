import { useState } from "react";
import { AlertTriangle, CheckCircle2, Terminal, X } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import MethodBadge from "../ui/MethodBadge";
import { parseCurlCommand } from "../../services/curlParser";

function CurlImportModal({ open, onClose, onImport }) {
  const [rawInput, setRawInput] = useState("");
  const [result, setResult] = useState(null);

  if (!open) return null;

  const handleParse = () => {
    setResult(parseCurlCommand(rawInput));
  };

  const handleConfirm = () => {
    if (!result?.ok) return;
    onImport(result.request);
    setRawInput("");
    setResult(null);
    onClose();
  };

  const handleClose = () => {
    setResult(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="curl-import-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-line rounded-[8px] shadow-[0_24px_60px_rgba(37,37,37,0.2)] p-6 flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-4 w-4 text-terracotta" strokeWidth={2} />
            <h3
              id="curl-import-title"
              className="font-display text-base font-bold uppercase tracking-tight text-ink"
            >
              Import cURL
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="text-muted hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Paste editor */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="curl-paste-input"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Paste cURL Command
            </label>
            <span className="font-mono text-[10px] text-muted">
              Parsed as text only · Never executed
            </span>
          </div>
          <textarea
            id="curl-paste-input"
            value={rawInput}
            onChange={(e) => {
              setRawInput(e.target.value);
              if (result) setResult(null);
            }}
            rows={7}
            spellCheck={false}
            placeholder={`curl -X POST "https://jsonplaceholder.typicode.com/posts" \\\n  -H "Content-Type: application/json" \\\n  -d '{"title":"Hello","body":"World","userId":1}'`}
            className="w-full p-4 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink leading-relaxed focus:outline-none focus:bg-surface focus:border-ink/45 resize-y"
          />
          <div className="flex justify-end">
            <Button variant="surface" size="sm" pill onClick={handleParse}>
              Parse Command
            </Button>
          </div>
        </div>

        {/* Validation Error */}
        {result && !result.ok && (
          <div className="p-4 bg-terracotta-soft/70 border border-terracotta rounded-[6px] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-ink shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-ink">
                Parse Error
              </p>
              <p className="font-mono text-xs text-ink/90">{result.error}</p>
            </div>
          </div>
        )}

        {/* Warnings */}
        {result?.ok && result.warnings?.length > 0 && (
          <div className="p-3.5 bg-sand-soft/70 border border-sand rounded-[6px] flex flex-col gap-1.5">
            {result.warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-ink font-mono">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Parsed Preview */}
        {result?.ok && (
          <div className="p-4 bg-paper border border-line rounded-[6px] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-terracotta" />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink">
                  Parsed Preview
                </span>
              </div>
              <Badge tone="neutral">Will not auto-send</Badge>
            </div>

            <div className="flex items-center gap-2.5">
              <MethodBadge method={result.request.method} />
              <span className="font-mono text-xs text-ink break-all">
                {result.request.url}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 font-mono text-[10px] text-muted">
              <Badge tone="surface">
                Params: {result.request.params.length}
              </Badge>
              <Badge tone="surface">
                Headers: {result.request.headers.length}
              </Badge>
              <Badge tone="surface">
                Auth: {result.request.auth.type.toUpperCase()}
              </Badge>
              {result.request.body && (
                <Badge tone="surface">
                  Body: {result.request.body.length} chars
                </Badge>
              )}
            </div>

            {result.request.body && (
              <pre className="p-3 bg-surface border border-line rounded-[4px] font-mono text-[11px] text-ink/90 max-h-32 overflow-auto">
                {result.request.body}
              </pre>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button variant="surface" size="sm" pill onClick={handleClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            pill
            onClick={handleConfirm}
            disabled={!result?.ok}
          >
            Import Request
          </Button>
        </div>
      </div>
    </div>
  );
}

export default CurlImportModal;
