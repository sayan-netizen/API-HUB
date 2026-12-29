import Card from "../ui/Card";
import Badge from "../ui/Badge";
import MethodBadge from "../ui/MethodBadge";
import { highlightJson } from "../../utils/jsonHighlight";

/**
 * Minimal XSS-safe Markdown-style text renderer (bold, inline code, line breaks).
 * Avoids dangerouslySetInnerHTML completely.
 */
function SafeMarkdown({ text }) {
  if (!text) return null;

  const lines = String(text).split("\n");
  return (
    <div className="flex flex-col gap-2 text-sm text-muted leading-relaxed">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;

        if (line.startsWith("### ")) {
          return (
            <h4 key={i} className="font-display text-sm font-bold uppercase tracking-wider text-ink mt-2">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h3 key={i} className="font-display text-base font-bold uppercase tracking-tight text-ink mt-3">
              {line.slice(3)}
            </h3>
          );
        }

        const isBullet = line.trimStart().startsWith("- ");
        const content = isBullet ? line.trimStart().slice(2) : line;

        const parts = content.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
        const rendered = parts.map((part, idx) => {
          if (part.startsWith("`") && part.endsWith("`")) {
            return (
              <code
                key={idx}
                className="px-1.5 py-0.5 bg-paper border border-line rounded-[3px] font-mono text-xs text-ink"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={idx} className="font-semibold text-ink">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return part;
        });

        return isBullet ? (
          <div key={i} className="flex items-start gap-2 pl-2">
            <span className="text-terracotta mt-0.5">•</span>
            <span>{rendered}</span>
          </div>
        ) : (
          <p key={i}>{rendered}</p>
        );
      })}
    </div>
  );
}

function JsonBlock({ raw }) {
  if (!raw || !raw.trim()) return null;
  let formatted = raw;
  let isJson = false;
  try {
    formatted = JSON.stringify(JSON.parse(raw), null, 2);
    isJson = true;
  } catch {
    formatted = raw;
  }

  return (
    <pre className="p-4 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink overflow-x-auto leading-relaxed">
      {isJson ? highlightJson(formatted) : formatted}
    </pre>
  );
}

function DocPreview({ doc }) {
  if (!doc) return null;

  const endpoints = doc.endpoints || [];
  const groups = endpoints.reduce((acc, ep) => {
    const g = ep.group || "General";
    if (!acc[g]) acc[g] = [];
    acc[g].push(ep);
    return acc;
  }, {});

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
      {/* Table of Contents */}
      <aside className="lg:sticky lg:top-24 p-4 bg-surface border border-line rounded-[6px] flex flex-col gap-3">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted pb-2 border-b border-line">
          Contents
        </span>
        <a
          href="#doc-overview"
          className="font-mono text-xs text-ink hover:text-terracotta transition-colors"
        >
          Overview
        </a>
        {doc.authInstructions && (
          <a
            href="#doc-auth"
            className="font-mono text-xs text-ink hover:text-terracotta transition-colors"
          >
            Authentication
          </a>
        )}
        {Object.entries(groups).map(([groupName, items]) => (
          <div key={groupName} className="flex flex-col gap-1.5 pt-2 border-t border-line/60">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
              {groupName}
            </span>
            {items.map((ep) => (
              <a
                key={ep.id}
                href={`#ep-${ep.id}`}
                className="flex items-center gap-2 text-xs text-ink hover:text-terracotta transition-colors truncate"
              >
                <span className="font-mono text-[9px] font-semibold text-terracotta w-11 shrink-0">
                  {ep.method}
                </span>
                <span className="truncate">{ep.name}</span>
              </a>
            ))}
          </div>
        ))}
      </aside>

      {/* Main Reading Column */}
      <article className="flex flex-col gap-8 min-w-0">
        {/* Overview */}
        <Card id="doc-overview" tone="surface" className="p-6 sm:p-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terracotta">v{doc.version || "1.0.0"}</Badge>
            {doc.baseUrl && <Badge tone="neutral">{doc.baseUrl}</Badge>}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-ink">
            {doc.title || "API Documentation"}
          </h1>
          <SafeMarkdown text={doc.description} />
        </Card>

        {/* Auth instructions */}
        {doc.authInstructions && (
          <Card id="doc-auth" tone="surface" className="p-6 flex flex-col gap-3">
            <h2 className="font-display text-lg font-bold uppercase tracking-tight text-ink pb-2 border-b border-line">
              Authentication
            </h2>
            <SafeMarkdown text={doc.authInstructions} />
          </Card>
        )}

        {/* Grouped Endpoints */}
        {Object.entries(groups).map(([groupName, items]) => (
          <section key={groupName} className="flex flex-col gap-4">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-muted pb-2 border-b border-line">
              {groupName}
            </h2>

            {items.map((ep) => (
              <Card
                key={ep.id}
                id={`ep-${ep.id}`}
                tone="surface"
                className="p-6 flex flex-col gap-5 scroll-mt-24"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-bold uppercase tracking-tight text-ink">
                      {ep.name}
                    </h3>
                    {ep.authType && ep.authType !== "none" && (
                      <Badge tone="sand">Auth: {ep.authType.toUpperCase()}</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 p-2.5 bg-paper border border-line rounded-[4px]">
                    <MethodBadge method={ep.method} />
                    <span className="font-mono text-xs text-ink break-all">
                      {ep.url || "/"}
                    </span>
                  </div>
                </div>

                {ep.description && <SafeMarkdown text={ep.description} />}

                {ep.params?.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                      Query Parameters
                    </span>
                    <div className="w-full overflow-x-auto border border-line rounded-[4px]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-paper border-b border-line font-mono text-[10px] uppercase text-muted">
                            <th className="px-3 py-2 border-r border-line">Parameter</th>
                            <th className="px-3 py-2 border-r border-line">Example</th>
                            <th className="px-3 py-2 border-r border-line">Required</th>
                            <th className="px-3 py-2">Description</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ep.params.map((p, i) => (
                            <tr key={i} className="border-b border-line/60 last:border-b-0">
                              <td className="px-3 py-2 border-r border-line/60 font-mono font-semibold text-ink">
                                {p.key}
                              </td>
                              <td className="px-3 py-2 border-r border-line/60 font-mono text-muted">
                                {p.value || "—"}
                              </td>
                              <td className="px-3 py-2 border-r border-line/60 font-mono text-muted">
                                {p.required ? "Yes" : "No"}
                              </td>
                              <td className="px-3 py-2 text-muted">{p.description || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {ep.headers?.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                      Headers
                    </span>
                    <div className="w-full overflow-x-auto border border-line rounded-[4px]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-paper border-b border-line font-mono text-[10px] uppercase text-muted">
                            <th className="px-3 py-2 border-r border-line">Header</th>
                            <th className="px-3 py-2 border-r border-line">Value</th>
                            <th className="px-3 py-2">Description</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ep.headers.map((h, i) => (
                            <tr key={i} className="border-b border-line/60 last:border-b-0">
                              <td className="px-3 py-2 border-r border-line/60 font-mono font-semibold text-ink">
                                {h.key}
                              </td>
                              <td className="px-3 py-2 border-r border-line/60 font-mono text-muted">
                                {h.value || "—"}
                              </td>
                              <td className="px-3 py-2 text-muted">{h.description || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {ep.requestBodyExample && (
                  <div className="flex flex-col gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                      Request Body Example
                    </span>
                    <JsonBlock raw={ep.requestBodyExample} />
                  </div>
                )}

                {ep.responseExample && (
                  <div className="flex flex-col gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                      Response Example
                    </span>
                    <JsonBlock raw={ep.responseExample} />
                  </div>
                )}

                {ep.statusCodes?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-line/60">
                    {ep.statusCodes.map((s, i) => (
                      <Badge key={i} tone={s.code >= 200 && s.code < 300 ? "slate" : "neutral"}>
                        {s.code} {s.description}
                      </Badge>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </section>
        ))}
      </article>
    </div>
  );
}

export default DocPreview;
