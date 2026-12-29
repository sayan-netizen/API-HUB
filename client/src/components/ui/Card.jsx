/**
 * Clean editorial container with hairline 1px border and warm paper surface.
 */
function Card({
  children,
  tone = "surface",
  interactive = false,
  className = "",
  ...props
}) {
  const tones = {
    surface: "bg-surface border-line",
    paper: "bg-paper border-line",
    terracotta: "bg-terracotta-soft border-terracotta/40",
    sand: "bg-sand-soft border-sand/60",
    slate: "bg-slate-soft border-slate/60",
    transparent: "bg-transparent border-line",
  };

  const motion = interactive ? "editorial-interactive cursor-pointer" : "";

  return (
    <div
      className={`border rounded-[6px] ${tones[tone] || tones.surface} ${motion} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
