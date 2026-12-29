# APIHub — Security Audit Report (Phase 11)

This document summarizes the security audit performed across the **APIHub** frontend (`client/`) and backend (`server/`).

## 1. Issues Discovered & Fixed

| # | Area | Severity | Issue | Fix Applied |
|---|---|---|---|---|
| 1 | Backend / Docs | **Medium** | `createDoc` in `server/src/controllers/docController.js` accepted `collectionId` without verifying that it was a valid ObjectId owned by `req.user.id`. | Added ObjectId validation and `Collection.findOne({ _id, userId })` ownership verification before creating docs. |
| 2 | Backend / Docs | **Medium** | `sanitizeEndpoints` in `docController.js` matched header descriptions by post-filter index, which could shift descriptions onto the wrong header when a sensitive header (`Authorization`, `Cookie`, `X-API-Key`) was stripped. | Refactored to filter sensitive headers inline while preserving each remaining header's exact description and metadata. |
| 3 | Backend / Headers | **Low** | Express exposed the default `X-Powered-By: Express` header and lacked baseline HTTP security headers. | Disabled `x-powered-by` and added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` in `server/src/app.js`. |
| 4 | Backend / Search | **Low** | Duplicate `escapeRegex` helper across `collectionController.js` and `savedRequestController.js`. | Consolidated into `server/src/utils/sanitize.js` and imported cleanly to ensure consistent regex-injection/ReDoS protection. |
| 5 | Backend / History | **Low** | `GET /api/history` lacked page-based pagination metadata for large histories. | Added `page`, `limit`, `total`, and `pages` pagination support to `historyController.js` using parallel `find` + `countDocuments`. |
| 6 | Frontend / Performance & DoS | **Low** | Regex-based JSON syntax highlighting ran unconditionally on arbitrarily large responses, risking main-thread freezes. | Guarded `ResponseBody.jsx` to fall back to plain `<pre>` rendering when payload exceeds `100,000` characters. |

## 2. Verified Security Controls

- **Authentication & Sessions:**
  - Passwords hashed with `bcrypt` (12 salt rounds); `password` excluded from queries via `select: false`.
  - JWT stored exclusively in `HttpOnly`, `SameSite=Lax` cookie (`Secure` enabled when `NODE_ENV=production`). Zero tokens stored in `localStorage` or `sessionStorage`.
  - Login and registration endpoints protected by `express-rate-limit` (25 requests / 15 min window).
  - Generic error message (`"Invalid email or password."`) prevents email enumeration.
- **CSRF & CORS:**
  - `csrfOriginCheck` rejects cross-origin state-changing requests carrying a session cookie (`403 Forbidden`).
  - CORS restricted to configured `CLIENT_URL` with `credentials: true`.
- **NoSQL Injection & Ownership:**
  - Explicit field allow-listing on all create/update operations (prevents mass assignment).
  - All protected routes enforce `requireAuth` and scope queries strictly to `userId: req.user.id`.
  - All `:id` params validated with `validateObjectId`.
  - Payload size capped at `256kb` (`express.json` / `express.urlencoded`).
- **API Execution (SSRF):**
  - APIHub executes requests directly from the **browser Fetch API**. There is **no backend proxy**, so server-side resources, internal VPC IPs, and localhost services cannot be accessed via SSRF.
- **Environment Secrets:**
  - Secret variables (`isSecret: true`) are stripped to `""` server-side before saving to MongoDB and kept strictly in React memory during the session.
- **Automated Test Sandbox:**
  - `client/src/services/testRunner.js` uses a **zero-`eval`, zero-`Function()` declarative parser**. Blocks access to globals (`window`, `document`, `localStorage`, cookies, secrets) and prototype keys (`__proto__`, `constructor`, `prototype`). Enforces size, count, and timeout limits.
- **cURL Import/Export:**
  - Pure string tokenization and POSIX escaping. Never executes shell commands. Masks secrets by default on export and warns on `-k/--insecure` and credentials on import.
- **Documentation Sharing:**
  - Public links use 24-byte `crypto.randomBytes` `base64url` tokens with a unique sparse index.
  - `GET /api/docs/public/:token` exposes only documentation content (no `userId`, `collectionId`, or credentials) and returns `404` once revoked.

## 3. Remaining Limitations & Recommendations

1. **Live MongoDB Atlas verification:** `server/.env` does not contain live `MONGODB_URI` / `JWT_SECRET` credentials in this environment, so database-backed integration flows should be verified against a staging MongoDB Atlas cluster before production rollout.
2. **Server-side token revocation:** Logout clears the HttpOnly cookie; for immediate revocation of stolen JWTs before expiry, add a short-lived token blocklist or rotating refresh tokens in Redis/MongoDB.
3. **Encrypted secret vault:** Environment secrets are intentionally session-only in React memory. Persisting secrets across reloads would require authenticated envelope encryption (e.g., KMS-backed AES-256-GCM).
4. **Dependency audit:** Earlier `npm audit` on `server/` reported transitive advisories; review and upgrade dependencies via `npm audit --prefix server` prior to public deployment.
5. **ESLint configuration:** No ESLint config is currently set up in the repository; adding ESLint with React hooks rules is recommended for ongoing CI checks.
