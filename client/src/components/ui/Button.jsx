/**
 * Minimalist editorial button with thin borders and terracotta primary accent.
 */
function Button({
  children,
  variant = "surface",
  size = "md",
  pill = false,
  className = "",
  type = "button",
  disabled = false,
  ...props
}) {
  const variants = {
    primary:
      "bg-terracotta text-ink border border-terracotta hover:bg-[#cf7659] hover:border-[#cf7659]",
    surface:
      "bg-surface text-ink border border-line hover:border-ink/40 hover:bg-paper",
    outline:
      "bg-transparent text-ink border border-ink/25 hover:border-ink/60 hover:bg-surface/60",
    ghost:
      "bg-transparent text-muted border border-transparent hover:text-ink hover:bg-surface/70",
    ink:
      "bg-ink text-surface border border-ink hover:bg-ink/90",
    danger:
      "bg-terracotta-soft text-ink border border-terracotta/60 hover:bg-terracotta hover:border-terracotta",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-2.5 text-sm",
  };

  const radius = pill ? "rounded-full" : "rounded-[4px]";
  const stateClasses = disabled
    ? "opacity-50 cursor-not-allowed"
    : "cursor-pointer active:scale-[0.99]";

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 font-sans font-medium tracking-tight transition-all duration-150 ${variants[variant] || variants.surface} ${sizes[size] || sizes.md} ${radius} ${stateClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
