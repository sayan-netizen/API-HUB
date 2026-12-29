/**
 * Restrained editorial HTTP method badge using the terracotta/sand/slate palette.
 */
const METHOD_STYLES = {
  GET: "bg-slate-soft text-ink border-slate",
  POST: "bg-terracotta-soft text-ink border-terracotta/70",
  PUT: "bg-sand-soft text-ink border-sand",
  PATCH: "bg-sand-soft text-ink border-sand",
  DELETE: "bg-ink text-surface border-ink",
};

function MethodBadge({ method = "GET", className = "" }) {
  const normalized = method.toUpperCase();
  const style = METHOD_STYLES[normalized] || "bg-paper text-ink border-line";

  return (
    <span
      className={`inline-flex items-center justify-center min-w-[54px] px-2 py-0.5 border rounded-[3px] font-mono text-[10px] font-semibold uppercase tracking-wider shrink-0 ${style} ${className}`}
    >
      {normalized}
    </span>
  );
}

export default MethodBadge;
