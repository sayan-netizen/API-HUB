import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import Header from "./Header";
import Logo from "../common/Logo";

/**
 * Minimal editorial application shell with floating pill navigation
 * over the subtle architectural grid paper canvas.
 */
function AppShell() {
  const [searchQuery, setSearchQuery] = useState("");
  const { pathname } = useLocation();
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const isAuthRoute = normalizedPath === "/login" || normalizedPath === "/register";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col w-full">
      {isAuthRoute ? (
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
      ) : (
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      )}

      <main
        className={`flex-1 w-full px-4 sm:px-6 lg:px-10 ${
          isAuthRoute ? "py-6 sm:py-10 flex items-center" : "pt-8 pb-16"
        }`}
      >
        <div className="mx-auto max-w-[1320px] w-full editorial-enter">
          <Outlet context={{ searchQuery, setSearchQuery }} />
        </div>
      </main>

      {!isAuthRoute && (
        <footer className="w-full px-4 sm:px-6 lg:px-10 py-6 border-t border-line/80 mt-auto">
          <div className="mx-auto max-w-[1320px] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            <span>APIHub — Editorial API Workspace</span>
            <span>Browser Fetch Engine · Local Session Storage</span>
          </div>
        </footer>
      )}
    </div>
  );
}

export default AppShell;
