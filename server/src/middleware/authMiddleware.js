import jwt from "jsonwebtoken";
import { AppError } from "../utils/AppError.js";
import { SESSION_COOKIE_NAME } from "../utils/authCookie.js";

/**
 * JWT authentication middleware for user-scoped routes.
 *
 * Reads the signed JWT from the HttpOnly `apihub_session` cookie first,
 * falling back to `Authorization: Bearer <token>` if explicitly supplied.
 */
export function requireAuth(req, _res, next) {
  let token = req.cookies?.[SESSION_COOKIE_NAME] || null;

  if (!token) {
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    }
  }

  if (!token) {
    return next(new AppError("Authentication required. Please sign in to continue.", 401));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(
      new AppError("Server authentication secret (JWT_SECRET) is not configured.", 500)
    );
  }

  try {
    const decoded = jwt.verify(token, secret);
    const userId = decoded.sub || decoded.id;
    if (!userId) {
      return next(new AppError("Invalid authentication token payload.", 401));
    }

    req.user = { id: String(userId) };
    return next();
  } catch {
    return next(new AppError("Invalid or expired session. Please sign in again.", 401));
  }
}
