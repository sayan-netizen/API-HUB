import { Suspense } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Globe2, Layers, Loader2, ShieldCheck } from "lucide-react";

const AUTH_HIGHLIGHTS = [
  {
    icon: Globe2,
    title: "Direct Browser Execution",
    detail: "Live HTTP testing with AbortController cancellation and zero SSRF proxy.",
  },
  {
    icon: ShieldCheck,
    title: "HttpOnly Session Security",
    detail: "Signed JWTs stay in HttpOnly cookies — never stored in localStorage.",
  },
  {
    icon: Layers,
    title: "Organized API Desk",
    detail: "Collections, environments, assertions, and shareable docs in one place.",
  },
];

const AUTH_COPY = {
  login: {
    titleTop: "Back To",
    titleAccent: "API",
    titleBottom: "Desk",
    subtitle:
      "Resume your collections, active environments, and live request history with encrypted HttpOnly sessions.",
    formTitle: "Welcome Back",
    formSubtitle: "Sign in to continue to your APIHub workspace.",
    requestSnippet: "/api/auth/login\nContent-Type: application/json",
    responseSnippet: "200 OK · Set-Cookie: apihub_session; HttpOnly",
  },
  register: {
    titleTop: "Build",
    titleAccent: "API",
    titleBottom: "Faster",
    subtitle:
      "Create a clean workspace for testing endpoints, managing environments, writing assertions, and publishing docs.",
    formTitle: "Create Account",
    formSubtitle: "Set up your APIHub profile in under a minute.",
    requestSnippet: "/api/auth/register\nContent-Type: application/json",
    responseSnippet: "201 Created · workspace initialized",
  },
};

/**
 * Persistent two-column editorial split layout for Sign In and Sign Up routes.
 * Stays mounted across /login <-> /register so the segmented indicator bar slides smoothly.
 */
function AuthLayout() {
  const { pathname } = useLocation();
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const isLogin = normalizedPath !== "/register";
  const copy = isLogin ? AUTH_COPY.login : AUTH_COPY.register;
  const slideClass = isLogin ? "auth-slide-left" : "auth-slide-right";

  return (
    <div className="w-full max-w-[1040px] mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_1fr] bg-surface border border-line rounded-[12px] overflow-hidden shadow-[0_24px_64px_rgba(37,37,37,0.08)]">
        {/* Left: Editorial Ink Showcase Panel (Desktop) */}
        <aside className="hidden lg:flex flex-col justify-between gap-10 p-10 bg-ink text-surface relative overflow-hidden">
          {/* Subtle architectural blueprint grid overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #f3f0e6 1px, transparent 1px), linear-gradient(to bottom, #f3f0e6 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />

          {/* Top subtle corner accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-terracotta/18 blur-3xl"
          />

          {/* Display Headline + HTTP Snippet */}
          <div key={`hero-${isLogin}`} className={`relative z-10 flex flex-col gap-6 ${slideClass}`}>
            <h1 className="font-display text-[2.85rem] font-bold uppercase tracking-[-0.03em] leading-[0.95] text-surface">
              {copy.titleTop}
              <br />
              <span className="inline-flex items-center gap-2.5 mt-1">
                <span className="inline-block bg-terracotta text-ink px-2.5 pb-0.5 rounded-[4px]">
                  {copy.titleAccent}
                </span>
                <span>{copy.titleBottom}</span>
              </span>
            </h1>

            <p className="text-sm text-surface/70 leading-relaxed max-w-sm">
              {copy.subtitle}
            </p>

            {/* Minimal HTTP exchange card */}
            <div className="rounded-[6px] border border-surface/12 bg-[#1c1c1b] overflow-hidden">
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-surface/10">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-terracotta" />
                  <span className="h-2 w-2 rounded-full bg-sand/80" />
                  <span className="h-2 w-2 rounded-full bg-slate/70" />
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-surface/45">
                  Auth Exchange
                </span>
              </div>
              <div className="p-3.5 flex flex-col gap-2 font-mono text-[11px] leading-relaxed">
                <div className="text-surface/90 whitespace-pre-wrap">
                  <span className="text-terracotta font-semibold">POST</span>{" "}
                  {copy.requestSnippet}
                </div>
                <div className="border-t border-dashed border-surface/12 pt-2 text-sand/90">
                  {copy.responseSnippet}
                </div>
              </div>
            </div>
          </div>

          {/* Highlights */}
          <div className="relative z-10 flex flex-col gap-3.5 pt-5 border-t border-surface/12">
            {AUTH_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-surface/15 bg-surface/5 text-terracotta">
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.85} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-xs font-semibold uppercase tracking-wider text-surface/95">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-surface/55 leading-snug mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right: Form Panel */}
        <section className="flex flex-col justify-center p-6 sm:p-10 lg:p-12 bg-surface overflow-hidden">
          {/* Sliding Mode Switcher */}
          <div
            className="relative grid grid-cols-2 p-1 rounded-full bg-paper border border-line mb-7 select-none"
            role="tablist"
            aria-label="Authentication mode"
          >
            {/* Sideways sliding indicator bar */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-terracotta shadow-[0_2px_6px_rgba(37,37,37,0.12)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isLogin ? "translate-x-0" : "translate-x-full"
              }`}
            />

            <Link
              to="/login"
              role="tab"
              aria-selected={isLogin}
              className={`relative z-10 py-2 text-center rounded-full font-mono text-[11px] uppercase tracking-[0.1em] transition-colors duration-200 ${
                isLogin
                  ? "text-ink font-semibold"
                  : "text-muted hover:text-ink"
              }`}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              role="tab"
              aria-selected={!isLogin}
              className={`relative z-10 py-2 text-center rounded-full font-mono text-[11px] uppercase tracking-[0.1em] transition-colors duration-200 ${
                !isLogin
                  ? "text-ink font-semibold"
                  : "text-muted hover:text-ink"
              }`}
            >
              Sign Up
            </Link>
          </div>

          {/* Animated Heading + Form Outlet */}
          <div key={isLogin ? "login" : "register"} className={slideClass}>
            <div className="flex flex-col gap-1.5 mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight leading-none text-ink">
                {copy.formTitle}
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                {copy.formSubtitle}
              </p>
            </div>

            <Suspense
              fallback={
                <div className="min-h-[260px] flex items-center justify-center">
                  <Loader2 className="h-5 w-5 text-terracotta animate-spin" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </section>
      </div>
    </div>
  );
}

export default AuthLayout;
