import { useState } from "react";
import { Check, Copy } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import { highlightJson } from "../../utils/jsonHighlight";

function ResponseBody({ response }) {
  const [viewMode, setViewMode] = useState("pretty");
  const [copied, setCopied] = useState(false);

  if (!response || response.isEmpty) {
    return (
      <div className="p-8 bg-paper/60 border border-dashed border-ink/20 rounded-[4px] text-center flex flex-col items-center gap-2">
        <Badge tone="neutral">Empty Body</Badge>
        <p className="text-sm text-muted">
          The server returned status <strong className="text-ink">{response?.status}</strong> with an empty body.
        </p>
      </div>
    );
  }

  const displayText =
    response.isJson && viewMode === "pretty"
      ? response.prettyJson
      : response.rawText;

  const isTooLargeToHighlight = displayText.length > 100_000;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={response.isJson ? "terracotta" : "slate"}>
            {response.isJson ? "JSON" : "Plain Text"}
          </Badge>
          {isTooLargeToHighlight && (
            <Badge tone="neutral">Large Payload · Plain View</Badge>
          )}
          {response.isJson && (
            <div className="inline-flex border border-line rounded-full overflow-hidden bg-paper p-0.5">
              {["pretty", "raw"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors ${
                    viewMode === mode
                      ? "bg-surface text-ink font-semibold border border-line"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          )}
        </div>

        <Button variant="surface" size="sm" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="h-3 w-3 text-terracotta" strokeWidth={2.5} />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" strokeWidth={2} />
              Copy
            </>
          )}
        </Button>
      </div>

      <pre className="w-full max-h-[460px] overflow-auto p-4 bg-paper border border-line rounded-[4px] font-mono text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
        {response.isJson && viewMode === "pretty" && !isTooLargeToHighlight
          ? highlightJson(displayText)
          : displayText}
      </pre>
    </div>
  );
}

export default ResponseBody;
