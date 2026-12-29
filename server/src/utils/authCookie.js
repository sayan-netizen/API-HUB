import jwt from "jsonwebtoken";
import { AppError } from "./AppError.js";

export const SESSION_COOKIE_NAME = "apihub_session";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new AppError(
      "Server JWT_SECRET is missing or too short (minimum 16 characters).",
      500
    );
  }
  return secret;
}

export function signSessionToken(userId, rememberMe = false) {
  const expiresIn = rememberMe ? "30d" : "24h";
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), { expiresIn });
}

export function getCookieOptions(rememberMe = false) {
  const isProd = process.env.NODE_ENV === "production";
  const options = {
    httpOnly: true,
    secure: isProd,
    // Cross-site frontends/backends (e.g. Vercel + Render) require SameSite=None over HTTPS.
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };

  if (rememberMe) {
    options.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
  } else {
    options.maxAge = 24 * 60 * 60 * 1000; // 24 hours
  }

  return options;
}

export function setSessionCookie(res, userId, rememberMe = false) {
  const token = signSessionToken(userId, rememberMe);
  res.cookie(SESSION_COOKIE_NAME, token, getCookieOptions(rememberMe));
  return token;
}

export function clearSessionCookie(res) {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  });
}
