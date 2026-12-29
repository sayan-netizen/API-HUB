import { useState } from "react";
import { Eye, EyeOff, ShieldAlert } from "lucide-react";
import Badge from "../ui/Badge";

const AUTH_TYPES = [
  { id: "none", label: "No Auth" },
  { id: "bearer", label: "Bearer Token" },
  { id: "basic", label: "Basic Auth" },
  { id: "apikey", label: "API Key" },
];

function AuthEditor({ auth, onChange }) {
  const [showSecret, setShowSecret] = useState(false);
  const update = (patch) => onChange({ ...auth, ...patch });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {AUTH_TYPES.map((opt) => {
            const active = auth.type === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => update({ type: opt.id })}
                className={`px-3 py-1.5 border rounded-full font-mono text-[11px] uppercase tracking-wider cursor-pointer transition-colors ${
                  active
                    ? "bg-terracotta text-ink border-terracotta font-semibold"
                    : "bg-paper text-muted border-line hover:text-ink hover:border-ink/30"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <Badge tone="neutral">
          <ShieldAlert className="h-3 w-3" strokeWidth={2} />
          In-Memory Only
        </Badge>
      </div>

      {auth.type === "none" && (
        <div className="p-4 bg-paper/60 border border-dashed border-ink/20 rounded-[4px] text-xs text-muted">
          This request will be sent without authentication headers or API key parameters.
        </div>
      )}

      {auth.type === "bearer" && (
        <div className="flex flex-col gap-1.5 max-w-xl">
          <label
            htmlFor="auth-bearer"
            className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
          >
            Bearer Token
          </label>
          <div className="relative">
            <input
              id="auth-bearer"
              type={showSecret ? "text" : "password"}
              value={auth.bearerToken}
              onChange={(e) => update({ bearerToken: e.target.value })}
              placeholder="Paste your JWT or access token"
              autoComplete="off"
              className="w-full h-9 px-3 pr-9 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
            />
            <button
              type="button"
              onClick={() => setShowSecret((v) => !v)}
              aria-label={showSecret ? "Hide token" : "Show token"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
            >
              {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <p className="font-mono text-[10px] text-muted">
            Sent as <code>Authorization: Bearer &lt;token&gt;</code>. Never persisted.
          </p>
        </div>
      )}

      {auth.type === "basic" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-basic-user"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Username
            </label>
            <input
              id="auth-basic-user"
              type="text"
              value={auth.basicUsername}
              onChange={(e) => update({ basicUsername: e.target.value })}
              placeholder="username"
              autoComplete="off"
              className="h-9 px-3 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-basic-pass"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="auth-basic-pass"
                type={showSecret ? "text" : "password"}
                value={auth.basicPassword}
                onChange={(e) => update({ basicPassword: e.target.value })}
                placeholder="password"
                autoComplete="off"
                className="w-full h-9 px-3 pr-9 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                aria-label={showSecret ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
              >
                {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {auth.type === "apikey" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-apikey-name"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Key Name
            </label>
            <input
              id="auth-apikey-name"
              type="text"
              value={auth.apiKeyName}
              onChange={(e) => update({ apiKeyName: e.target.value })}
              placeholder="e.g. X-API-Key"
              className="h-9 px-3 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-apikey-value"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Value
            </label>
            <div className="relative">
              <input
                id="auth-apikey-value"
                type={showSecret ? "text" : "password"}
                value={auth.apiKeyValue}
                onChange={(e) => update({ apiKeyValue: e.target.value })}
                placeholder="your_api_key"
                autoComplete="off"
                className="w-full h-9 px-3 pr-9 bg-paper border border-line rounded-[4px] font-mono text-xs text-ink focus:outline-none focus:bg-surface focus:border-ink/40"
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                aria-label={showSecret ? "Hide key" : "Show key"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
              >
                {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              Add To
            </span>
            <div className="flex gap-1.5 h-9">
              {[
                { id: "header", label: "Header" },
                { id: "query", label: "Query Param" },
              ].map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => update({ apiKeyIn: loc.id })}
                  className={`flex-1 px-2 border rounded-[4px] font-mono text-[11px] uppercase tracking-wide cursor-pointer ${
                    auth.apiKeyIn === loc.id
                      ? "bg-terracotta text-ink border-terracotta font-semibold"
                      : "bg-paper text-muted border-line hover:text-ink"
                  }`}
                >
                  {loc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AuthEditor;
