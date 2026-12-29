import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  AtSign,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../services/api";

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: "" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^a-zA-Z0-9]/.test(pw) || pw.length >= 12) score += 1;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] };
}

function RegisterPage() {
  const navigate = useNavigate();
  const { register, isAuthenticated, isLoading } = useAuth();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/workspace" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2 || fullName.trim().length > 80) {
      setError("Full name must be between 2 and 80 characters.");
      return;
    }
    if (
      username.trim().length < 3 ||
      username.trim().length > 40 ||
      !/^[a-zA-Z0-9_.-]+$/.test(username.trim())
    ) {
      setError(
        "Username must be 3–40 characters (letters, numbers, dots, underscores, hyphens only)."
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        confirmPassword,
      });
      navigate("/workspace", { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Unable to create your account."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-2.5 bg-terracotta-soft/75 border border-terracotta rounded-[6px] font-mono text-xs text-ink"
          >
            <AlertCircle className="h-4 w-4 text-ink shrink-0 mt-0.5" strokeWidth={2} />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reg-fullname"
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
            >
              Full Name
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                strokeWidth={1.75}
              />
              <input
                id="reg-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                placeholder="Sayan Mondal"
                className="w-full h-10 pl-9 pr-3 bg-paper border border-line rounded-[6px] text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:bg-surface focus:border-ink/50 focus:ring-2 focus:ring-terracotta/25 transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reg-username"
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
            >
              Username
            </label>
            <div className="relative">
              <AtSign
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
                strokeWidth={1.9}
              />
              <input
                id="reg-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="sayan_mondal"
                className="w-full h-10 pl-9 pr-3 bg-paper border border-line rounded-[6px] font-mono text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:bg-surface focus:border-ink/50 focus:ring-2 focus:ring-terracotta/25 transition-all"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-email"
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
              strokeWidth={1.75}
            />
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="sayan.mondal@example.com"
              className="w-full h-10 pl-10 pr-3.5 bg-paper border border-line rounded-[6px] text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:bg-surface focus:border-ink/50 focus:ring-2 focus:ring-terracotta/25 transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reg-password"
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                strokeWidth={1.75}
              />
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="8+ characters"
                className="w-full h-10 pl-9 pr-9 bg-paper border border-line rounded-[6px] text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:bg-surface focus:border-ink/50 focus:ring-2 focus:ring-terracotta/25 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink cursor-pointer transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reg-confirm"
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                strokeWidth={1.75}
              />
              <input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Repeat password"
                className="w-full h-10 pl-9 pr-8 bg-paper border border-line rounded-[6px] text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:bg-surface focus:border-ink/50 focus:ring-2 focus:ring-terracotta/25 transition-all"
              />
              {passwordsMatch && (
                <Check
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink"
                  strokeWidth={2.5}
                />
              )}
            </div>
          </div>
        </div>

        {/* Live Password Strength Meter */}
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((level) => {
              const filled = strength.score >= level;
              const barColor =
                strength.score <= 1
                  ? "bg-terracotta"
                  : strength.score === 2
                    ? "bg-sand"
                    : strength.score === 3
                      ? "bg-slate"
                      : "bg-ink";
              return (
                <div
                  key={level}
                  className={`h-1 rounded-full transition-colors ${
                    filled ? barColor : "bg-line"
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] text-muted">
            <span>
              {password.length >= 8
                ? "Minimum length met"
                : "Use 8+ characters with mixed case or numbers"}
            </span>
            {strength.label && (
              <span className="uppercase tracking-wider font-semibold text-ink">
                {strength.label}
              </span>
            )}
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          pill
          disabled={submitting}
          className="w-full h-11 mt-1 font-mono text-xs uppercase tracking-[0.1em] font-semibold"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account…
            </>
          ) : (
            <>
              <span>Create Account</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
            </>
          )}
        </Button>

        <p className="text-center text-xs text-muted pt-3 border-t border-line/70">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-ink font-semibold underline decoration-terracotta underline-offset-4 hover:text-terracotta transition-colors"
          >
            Sign in
          </Link>
        </p>
    </form>
  );
}

export default RegisterPage;
