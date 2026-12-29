import { useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, Pencil, Sparkles } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import { methodSupportsBody, validateJsonBody } from "../../services/requestService";
import { highlightJson } from "../../utils/jsonHighlight";

function BodyEditor({ method, body, onChange }) {
  const [previewMode, setPreviewMode] = useState(false);
  const supportsBody = methodSupportsBody(method);
  const validation = validateJsonBody(body);

  const handleFormat = () => {
    if (validation.ok && !validation.isEmpty) {
      onChange(validation.formatted);
    }
  };

  if (!supportsBody) {
    return (
      <div className="p-5 bg-paper/60 border border-dashed border-ink/20 rounded-[4px] flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Badge tone="neutral">{method}</Badge>
          <span className="font-display text-sm font-semibold text-ink">
            Request body disabled for {method}
          </span>
        </div>
        <p className="text-xs text-muted">
          Select POST, PUT, PATCH, or DELETE to attach a JSON request payload.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            JSON Payload
          </span>
          <Badge tone="slate">application/json</Badge>
          {body.trim().length > 0 &&
            (validation.ok ? (
              <Badge tone="sand">
                <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                Valid JSON
              </Badge>
            ) : (
              <Badge tone="terracotta">
                <AlertTriangle className="h-3 w-3" strokeWidth={2} />
                Invalid JSON
              </Badge>
            ))}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="surface"
            size="sm"
            onClick={handleFormat}
            disabled={!validation.ok || validation.isEmpty}
          >
            <Sparkles className="h-3 w-3" strokeWidth={2} />
            Format
          </Button>
          <Button
            variant={previewMode ? "primary" : "surface"}
            size="sm"
            onClick={() => setPreviewMode((p) => !p)}
            disabled={body.trim().length === 0}
          >
            {previewMode ? (
              <>
                <Pencil className="h-3 w-3" strokeWidth={2} />
                Edit
              </>
            ) : (
              <>
                <Eye className="h-3 w-3" strokeWidth={2} />
                Highlight
              </>
            )}
          </Button>
        </div>
      </div>

      {previewMode && validation.ok && !validation.isEmpty ? (
        <pre className="w-full min-h-[168px] max-h-[340px] overflow-auto p-4 bg-paper border border-line rounded-[4px] font-mono text-xs sm:text-sm leading-relaxed">
          {highlightJson(validation.formatted)}
        </pre>
      ) : (
        <textarea
          value={body}
          onChange={(e) => onChange(e.target.value)}
          rows={7}
          spellCheck={false}
          placeholder={`{\n  "title": "Hello APIHub",\n  "body": "Testing POST request",\n  "userId": 1\n}`}
          aria-label="JSON request body"
          className={`w-full p-4 bg-paper border rounded-[4px] font-mono text-xs sm:text-sm text-ink leading-relaxed focus:outline-none focus:bg-surface resize-y ${
            body.trim() && !validation.ok
              ? "border-terracotta ring-1 ring-terracotta/50"
              : "border-line focus:border-ink/40"
          }`}
        />
      )}

      {body.trim().length > 0 && !validation.ok && (
        <div className="flex items-start gap-2 px-3 py-2 bg-terracotta-soft/70 border border-terracotta/60 rounded-[4px] text-xs text-ink font-mono">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-terracotta" strokeWidth={2} />
          <span>{validation.error}</span>
        </div>
      )}
    </div>
  );
}

export default BodyEditor;
