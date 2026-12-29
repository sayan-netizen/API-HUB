import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../services/api";

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const redirectTo = location.state?.from?.pathname || "/workspace";

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) {
      setError("Please enter a valid email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password, rememberMe });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Invalid email or password."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-2.5 bg-terracotta-soft/75 border border-terracotta rounded-[6px] font-mono text-xs text-ink"
          >
            <AlertCircle className="h-4 w-4 text-ink shrink-0 mt-0.5" strokeWidth={2} />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="login-email"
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
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="developer@example.com"
              className="w-full h-11 pl-10 pr-3.5 bg-paper border border-line rounded-[6px] text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:bg-surface focus:border-ink/50 focus:ring-2 focus:ring-terracotta/25 transition-all"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="login-password"
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
          >
            Password
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
              strokeWidth={1.75}
            />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="w-full h-11 pl-10 pr-11 bg-paper border border-line rounded-[6px] text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:bg-surface focus:border-ink/50 focus:ring-2 focus:ring-terracotta/25 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink cursor-pointer transition-colors"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-3.5 w-3.5 accent-terracotta cursor-pointer rounded"
            />
            <span>Keep me signed in</span>
          </label>
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted/80">
            {rememberMe ? "30d session" : "24h session"}
          </span>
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
              Signing in…
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
            </>
          )}
        </Button>

        <p className="text-center text-xs text-muted pt-3 border-t border-line/70">
          New to APIHub?{" "}
          <Link
            to="/register"
            className="text-ink font-semibold underline decoration-terracotta underline-offset-4 hover:text-terracotta transition-colors"
          >
            Create an account
          </Link>
        </p>
    </form>
  );
}

export default LoginPage;
