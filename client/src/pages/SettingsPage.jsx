import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Palette, Sliders, User } from "lucide-react";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import SectionHeader from "../components/ui/SectionHeader";
import { useAuth } from "../context/AuthContext";

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-line last:border-b-0">
      <div className="min-w-0">
        <p className="font-display text-sm font-semibold text-ink">{label}</p>
        <p className="text-xs text-muted mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative w-11 h-6 shrink-0 rounded-full border transition-colors cursor-pointer ${
          checked
            ? "bg-terracotta border-terracotta"
            : "bg-paper border-line"
        }`}
      >
        <span
          className={`block h-4 w-4 rounded-full transition-transform ${
            checked
              ? "translate-x-[22px] bg-surface"
              : "translate-x-[3px] bg-ink/50"
          }`}
        />
      </button>
    </div>
  );
}

const SWATCHES = [
  { name: "Ivory", hex: "#F3F0E6", cls: "bg-paper" },
  { name: "Surface", hex: "#F8F6EF", cls: "bg-surface" },
  { name: "Ink", hex: "#252525", cls: "bg-ink" },
  { name: "Terracotta", hex: "#D98265", cls: "bg-terracotta" },
  { name: "Sand", hex: "#D8B98C", cls: "bg-sand" },
  { name: "Blue-Grey", hex: "#A8B6C0", cls: "bg-slate" },
];

function SettingsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [autoFormat, setAutoFormat] = useState(true);
  const [sendCookies, setSendCookies] = useState(false);
  const [sslVerify, setSslVerify] = useState(true);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader index="SYSTEM" title="Settings" meta="Account & UI" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Account Information */}
        <Card tone="surface" className="p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
            <div className="flex items-center gap-3">
              <User className="h-4 w-4 text-terracotta" strokeWidth={2} />
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                  Account
                </h3>
                <p className="text-xs text-muted">Authenticated via HttpOnly cookie</p>
              </div>
            </div>
            <Badge tone="terracotta">Active</Badge>
          </div>

          {user ? (
            <div className="flex flex-col gap-2.5 text-sm">
              <div className="flex items-center justify-between gap-2 py-1 border-b border-line/60">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Full Name
                </span>
                <span className="font-medium text-ink">{user.fullName}</span>
              </div>
              <div className="flex items-center justify-between gap-2 py-1 border-b border-line/60">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Username
                </span>
                <span className="font-mono text-xs text-ink">@{user.username}</span>
              </div>
              <div className="flex items-center justify-between gap-2 py-1 border-b border-line/60">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Email
                </span>
                <span className="font-mono text-xs text-ink">{user.email}</span>
              </div>
              {user.createdAt && (
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Joined
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted">No active account session found.</p>
          )}

          <div className="flex justify-end">
            <Button variant="danger" size="sm" pill onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" strokeWidth={2} />
              Log Out
            </Button>
          </div>
        </Card>

        {/* Visual System */}
        <Card tone="surface" className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3 pb-3 border-b border-line">
            <Palette className="h-4 w-4 text-terracotta" strokeWidth={2} />
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
                Visual System
              </h3>
              <p className="text-xs text-muted">
                Minimalist Editorial Technical Palette
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {SWATCHES.map((swatch) => (
              <div
                key={swatch.name}
                className="flex items-center gap-2.5 p-2 bg-paper border border-line rounded-[4px]"
              >
                <span
                  className={`h-6 w-6 shrink-0 rounded-[3px] border border-ink/15 ${swatch.cls}`}
                />
                <div className="leading-tight min-w-0">
                  <p className="font-mono text-[10px] font-semibold text-ink truncate">
                    {swatch.name}
                  </p>
                  <p className="font-mono text-[9px] text-muted">{swatch.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card tone="surface" className="p-6 flex flex-col gap-1">
        <div className="flex items-center gap-3 pb-3 border-b border-line">
          <Sliders className="h-4 w-4 text-terracotta" strokeWidth={2} />
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ink">
              Request Preferences
            </h3>
            <p className="text-xs text-muted">
              UI preview toggles (not persisted to a server)
            </p>
          </div>
        </div>

        <ToggleRow
          label="Auto-format JSON responses"
          description="Pretty-print valid JSON bodies inside the response viewer."
          checked={autoFormat}
          onChange={() => setAutoFormat((v) => !v)}
        />
        <ToggleRow
          label="Include cookies automatically"
          description="Attach stored workspace cookies to outgoing requests."
          checked={sendCookies}
          onChange={() => setSendCookies((v) => !v)}
        />
        <ToggleRow
          label="Verify SSL certificates"
          description="Require valid TLS certificates on HTTPS endpoints."
          checked={sslVerify}
          onChange={() => setSslVerify((v) => !v)}
        />
      </Card>
    </div>
  );
}

export default SettingsPage;
