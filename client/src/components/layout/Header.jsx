import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, LogOut, Menu, Search, X } from "lucide-react";
import Logo from "../common/Logo";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";

const NAV_LINKS = [
  { to: "/", label: "Overview", end: true },
  { to: "/workspace", label: "Workspace" },
  { to: "/collections", label: "Collections" },
  { to: "/history", label: "History" },
  { to: "/environments", label: "Environments" },
  { to: "/docs", label: "Docs" },
  { to: "/settings", label: "Settings" },
];

function Header({ searchQuery, onSearchChange }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const isAuthRoute = normalizedPath === "/login" || normalizedPath === "/register";

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/login");
  };

  if (isAuthRoute) {
    return (
      <header className="sticky top-0 z-30 w-full px-4 sm:px-6 lg:px-10 pt-4 pb-2 pointer-events-none">
        <div className="mx-auto max-w-[1320px] flex items-center justify-between gap-3 pointer-events-auto">
          <NavLink
            to="/"
            className="flex items-center px-3 py-2 rounded-full bg-surface/90 border border-line backdrop-blur-[2px] shadow-[0_2px_10px_rgba(37,37,37,0.03)] hover:border-ink/35 transition-colors"
            aria-label="APIHub Home"
          >
            <Logo />
          </NavLink>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 w-full px-4 sm:px-6 lg:px-10 pt-4 pb-2 pointer-events-none">
      <div className="mx-auto max-w-[1320px] flex items-center justify-between gap-3 pointer-events-auto">
        {/* Left: Compact Logo */}
        <NavLink
          to="/"
          className="flex items-center px-3 py-2 rounded-full bg-surface/90 border border-line backdrop-blur-[2px] shadow-[0_2px_10px_rgba(37,37,37,0.03)]"
        >
          <Logo />
        </NavLink>

        {/* Center: Floating rounded navigation container (Desktop) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-surface/95 border border-line shadow-[0_4px_20px_rgba(37,37,37,0.05)]"
        >
          {NAV_LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `px-3.5 py-1.5 rounded-full font-mono text-[11px] uppercase tracking-[0.08em] transition-all duration-150 ${
                  isActive
                    ? "bg-terracotta text-ink font-semibold"
                    : "text-muted hover:text-ink hover:bg-paper/80"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Optional search toggle + pill CTA + mobile menu */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center">
            {searchOpen || searchQuery ? (
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted"
                  strokeWidth={2}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onBlur={() => {
                    if (!searchQuery) setSearchOpen(false);
                  }}
                  autoFocus
                  placeholder="Filter…"
                  aria-label="Search workspace"
                  className="h-9 w-40 md:w-48 pl-8 pr-7 rounded-full bg-surface border border-line text-xs font-mono text-ink placeholder:text-muted/70 focus:outline-none focus:border-ink/45"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange("");
                      setSearchOpen(false);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 text-muted hover:text-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface border border-line text-muted hover:text-ink hover:border-ink/35 transition-colors cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>

          {isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/settings")}
                className="h-9 px-3 rounded-full bg-surface border border-line font-mono text-[11px] text-ink hover:border-ink/35 transition-colors cursor-pointer"
                title={user?.email}
              >
                @{user?.username}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                title="Log out"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface border border-line text-muted hover:text-ink hover:border-terracotta transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          ) : (
            <Button
              variant="surface"
              size="sm"
              pill
              onClick={() => navigate("/login")}
              className="hidden sm:inline-flex h-9 px-3.5 font-mono text-[11px] uppercase tracking-wider whitespace-nowrap"
            >
              Sign In
            </Button>
          )}

          <Button
            variant="primary"
            size="sm"
            pill
            onClick={() => navigate("/workspace")}
            className="h-9 px-3 sm:px-4 font-mono text-[11px] uppercase tracking-wider whitespace-nowrap"
          >
            <span className="hidden sm:inline">New Request</span>
            <span className="sm:hidden">New</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.25} />
          </Button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full bg-surface border border-line text-ink cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={2} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Floating Drawer */}
      {mobileOpen && (
        <div className="lg:hidden pointer-events-auto mt-2 mx-auto max-w-[1320px] rounded-[12px] bg-surface border border-line p-3 shadow-[0_12px_32px_rgba(37,37,37,0.08)] flex flex-col gap-2">
          <div className="relative flex items-center sm:hidden mb-1">
            <Search
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted"
              strokeWidth={2}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search requests, collections…"
              className="h-9 w-full pl-8 pr-3 rounded-full bg-paper border border-line text-xs font-mono text-ink placeholder:text-muted/70 focus:outline-none focus:border-ink/40"
            />
          </div>
          <nav className="grid grid-cols-2 gap-1.5" aria-label="Mobile Navigation">
            {NAV_LINKS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-[6px] font-mono text-[11px] uppercase tracking-wider transition-colors ${
                    isActive
                      ? "bg-terracotta text-ink font-semibold"
                      : "bg-paper/70 text-muted hover:text-ink"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

export default Header;
