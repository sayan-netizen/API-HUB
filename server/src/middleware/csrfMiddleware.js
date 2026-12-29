import { AppError } from "../utils/AppError.js";
import { SESSION_COOKIE_NAME } from "../utils/authCookie.js";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Defense-in-depth CSRF Origin verification for cookie-authenticated mutations.
 * Allows requests without a session cookie, safe methods (GET/HEAD/OPTIONS),
 * and requests whose Origin/Referer matches the configured CLIENT_URL.
 */
export function csrfOriginCheck(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) return next();

  const hasSessionCookie = Boolean(req.cookies?.[SESSION_COOKIE_NAME]);
  if (!hasSessionCookie) return next();

  const allowedOrigin = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;

  if (originHeader) {
    const normalized = originHeader.replace(/\/$/, "");
    if (normalized !== allowedOrigin) {
      return next(new AppError("CSRF protection: cross-origin request rejected.", 403));
    }
    return next();
  }

  if (refererHeader) {
    try {
      const refererOrigin = new URL(refererHeader).origin.replace(/\/$/, "");
      if (refererOrigin !== allowedOrigin) {
        return next(new AppError("CSRF protection: invalid request referer.", 403));
      }
      return next();
    } catch {
      return next(new AppError("CSRF protection: malformed request referer.", 403));
    }
  }

  return next();
}
