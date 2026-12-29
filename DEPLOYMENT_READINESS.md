# APIHub — Deployment Readiness Report (Phase 12)

> **Inspection Only:** No deployments, hosting accounts, external connections, database modifications, or code rewrites were performed during this phase.

---

## A. Overall Readiness

### **Status: Ready after minor fixes**

The application builds cleanly, passes all 17 automated unit tests, has zero frontend dependency vulnerabilities, and has no committed secrets. However, **three deployment-blocking configuration items** must be addressed before deploying to **Vercel (frontend)** + **Render (backend)** + **MongoDB Atlas (database)**:

1. **Cross-site HttpOnly cookie setting (`SameSite=Lax` → `SameSite=None; Secure`)** when Vercel and Render run on different domains.
2. **Vercel SPA rewrite (`client/vercel.json`)** so React Router paths do not 404 on hard refresh.
3. **Mongoose / MongoDB driver upgrade** to resolve 2 critical production advisories reported by `npm audit --prefix server --omit=dev`.

---

## B. Frontend Readiness (Vercel)

| Check | Status | Notes |
|---|---|---|
| Vite production build | **PASS** | `dist/` built cleanly in `3.21s` (`index-*.js` `360.99 kB` / `116.66 kB` gzip) with route code-splitting. |
| Dependency vulnerabilities | **PASS** | `npm audit --prefix client --omit=dev` → **0 vulnerabilities**. |
| API base URL config | **PASS** | Uses `import.meta.env.VITE_API_BASE_URL` in `client/src/services/api.js` (falls back to `http://localhost:5000` for local dev only). |
| Hardcoded `localhost` references | **PASS (safe)** | Only in `api.js` fallback and unused preview mock data (`mockData.js`). |
| Static asset paths | **PASS** | Standard Vite root-relative `/assets/*` output. |
| SPA fallback routing | **ACTION REQUIRED** | **Missing `client/vercel.json`.** Direct browser refreshes on `/workspace`, `/collections/:id`, `/docs`, `/docs/share/:token`, `/login`, or `/register` will return 404 on Vercel without a rewrite to `/index.html`. |

**Required for Vercel:**
- Set **Root Directory** to `client`.
- Build command: `npm run build` | Output directory: `dist`.
- Add `client/vercel.json`:
  ```json
  {
    "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
  }
  ```
- Set environment variable `VITE_API_BASE_URL` to your deployed Render backend URL (no trailing slash).

---

## C. Backend Readiness (Render)

| Check | Status | Notes |
|---|---|---|
| Production start script | **PASS** | `server/package.json` defines `"start": "node src/server.js"`. |
| Dynamic `PORT` | **PASS** | Reads `process.env.PORT \|\| 5000`. |
| Health-check endpoint | **PASS** | `GET /api/health` returns `{ success, status, database }`. |
| CORS configuration | **PASS** | Restricted to `process.env.CLIENT_URL` with `credentials: true`. |
| Cookie config (`SameSite`) | **BLOCKER (cross-site)** | `server/src/utils/authCookie.js` uses `sameSite: "lax"`. If frontend is on `*.vercel.app` and backend is on `*.onrender.com`, browsers treat them as cross-site and **will drop the HttpOnly cookie**. Use `sameSite: "none"` + `secure: true` in production (or route both under one custom domain / Vercel rewrite proxy). |
| Reverse proxy IP (`trust proxy`) | **RECOMMENDED** | Add `app.set("trust proxy", 1)` in `server/src/app.js` so `express-rate-limit` tracks real client IPs behind Render's proxy. |
| Graceful shutdown | **RECOMMENDED** | `server/src/server.js` does not handle `SIGTERM`/`SIGINT` to close the HTTP server and disconnect Mongoose cleanly during Render redeploys. |
| Error handling & payload caps | **PASS** | Centralized error handler (no stack traces outside `development`) and `256kb` JSON payload limit. |
| Security headers | **PASS** | `x-powered-by` disabled; `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` enabled. |
| Rate limiting | **PASS** | `express-rate-limit` active on `/api/auth/register` and `/api/auth/login`. |

**Required for Render:**
- Set **Root Directory** to `server`.
- Build command: `npm install` | Start command: `npm start`.
- Health check path: `/api/health`.
- Configure production environment variables (see Section E).

---

## D. Database Readiness (MongoDB Atlas)

| Check | Status | Notes |
|---|---|---|
| Connection module | **PASS** | `server/src/config/db.js` connects via `process.env.MONGODB_URI` with `serverSelectionTimeoutMS: 8000` and clear error logging. |
| Schemas & indexes | **PASS** | Models for `User` (unique `username`/`email`), `Collection`, `SavedRequest`, `RequestHistory`, `Environment`, and `ApiDoc` (unique sparse `shareToken`), all indexed on `userId`. |
| Data ownership & isolation | **PASS** | All protected queries/updates/deletes filter strictly on `userId: req.user.id`. |
| Credential handling | **PASS** | No credentials committed; `.env` is ignored by `.gitignore`. |
| Driver vulnerabilities | **BLOCKER** | `npm audit --prefix server --omit=dev` flagged **2 critical** advisories in `mongodb` (transitive via `mongoose@8.x`). Upgrading to `mongoose@9.x` requires testing before production launch. |

**MongoDB Atlas Checklist:**
- Create a dedicated database user with least-privilege `readWrite` access on the `apihub` database.
- Restrict Network Access IP allowlist (or configure Render outbound IPs if on a paid tier; otherwise review TLS + strong credentials).
- Use the `mongodb+srv://` connection string in Render's `MONGODB_URI` env var.

---

## E. Required Environment Variables

| Variable | Side | Purpose | Required in Prod |
|---|---|---|---|
| `VITE_API_BASE_URL` | Frontend (`client`) | Base URL of the deployed Render Express API (e.g. `https://apihub-api.onrender.com`). | **Yes** |
| `PORT` | Backend (`server`) | HTTP listen port (automatically injected by Render). | Auto |
| `NODE_ENV` | Backend (`server`) | Set to `production` to enable `Secure` cookies and hide error stack traces. | **Yes** |
| `MONGODB_URI` | Backend (`server`) | MongoDB Atlas connection string. | **Yes** |
| `JWT_SECRET` | Backend (`server`) | Strong random secret (minimum 16 chars; recommended 32+ bytes hex). | **Yes** |
| `CLIENT_URL` | Backend (`server`) | Exact deployed frontend origin (e.g. `https://apihub.vercel.app`) for CORS and CSRF Origin checks. | **Yes** |

*No secret values are included in this document.*

---

## F. Security Issues

1. **Critical (`server/` dependency audit):** `mongodb` driver advisories (`GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm`, `GHSA-c5cf-gf4q-92vj`) via `mongoose`. Plan upgrade to patched `mongoose@9.x` and re-test.
2. **High (Auth cookie cross-site behavior):** `sameSite: "lax"` will silently prevent authenticated requests across separate Vercel/Render domains unless updated to `sameSite: "none"` (with `secure: true`) or served under the same eTLD+1 site.
3. **No committed secrets:** Verified only `client/.env.example` and `server/.env.example` exist in the repository.
4. **No SSRF proxy:** All external API testing runs in the browser via Fetch API.
5. **No `eval` / `Function` / `dangerouslySetInnerHTML`:** Test runner and Markdown preview are strictly declarative/safe.

---

## G. Build & Test Verification Results (Executed)

| Command | Result |
|---|---|
| `npm audit --prefix server --omit=dev` | **2 critical** (`mongodb` / `mongoose`) — upgrade noted above |
| `npm audit --prefix client --omit=dev` | **0 vulnerabilities** |
| `node --test client/src/services/__tests__/curl.test.js client/src/services/__tests__/testRunner.test.js client/src/utils/__tests__/docExporters.test.js` | **17/17 PASS** (`1041.66 ms`) |
| `npm run build --prefix client` | **PASS** (`3.21s`, 0 errors, 0 warnings) |
| ESLint | **Not configured** |
| TypeScript type check | **N/A** (JavaScript/JSX project) |

---

## H. Prioritized Pre-Deployment Checklist

- [ ] **P0 — Update `mongoose` / `mongodb` driver** to a patched version and re-run backend checks.
- [ ] **P0 — Configure cross-site cookie policy** (`sameSite: "none"`, `secure: true` in production) OR plan a same-site domain/proxy setup.
- [ ] **P0 — Add `client/vercel.json`** SPA rewrite rule for React Router routes.
- [ ] **P1 — Add `app.set("trust proxy", 1)`** in `server/src/app.js` for accurate rate limiting behind Render.
- [ ] **P1 — Add graceful shutdown** (`SIGTERM` / `SIGINT`) in `server/src/server.js`.
- [ ] **P1 — Verify live MongoDB Atlas flow** (register, duplicate check, login, cookie persistence across refresh, logout, CRUD, doc share/revoke, and two-user isolation).
- [ ] **P2 — Add ESLint configuration** for CI consistency.
- [ ] **P2 — Remove unused `mockData.js`** once all views are verified exclusively against MongoDB.
