# APIHub

A lightweight, full-stack **MERN** API testing and documentation platform designed with a **Minimalist Editorial Technical** aesthetic (warm ivory `#F3F0E6` background, subtle architectural grid, bold uppercase typography, and muted terracotta `#D98265` accents).

## Features

- **Live HTTP Request Engine:** Execute `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` requests directly from the browser via Fetch API with `AbortController` cancellation, URL/JSON validation, CORS error explanations, and syntax-highlighted responses.
- **Request Configuration:** Query params, custom headers, formatted JSON body editor, and in-memory auth (`None`, `Bearer`, `Basic`, `API Key` in header or query param).
- **Authentication & Sessions:** Redesigned split-panel Sign In / Sign Up views with a sideways sliding mode bar, distraction-free auth header, live password strength indicator, `bcrypt` password hashing, `HttpOnly` JWT cookies (`SameSite=Lax` in dev; `SameSite=None; Secure` in production), quiet `GET /api/auth/session` restore endpoint, CSRF Origin checks, and rate limiting. Zero tokens in `localStorage`/`sessionStorage`.
- **Collections & Saved Requests:** Full CRUD, expandable collection tree, Save / Save As, unsaved-changes detection, duplicate, move between collections, search, method filtering, and sorting.
- **Environments & Variables:** Manage `Development`, `Testing`, `Production`, etc. Interpolate `{{variables}}` across URLs, params, headers, bodies, and auth fields without mutating saved requests. Secret variables are masked and kept strictly session-only in memory.
- **cURL Import & Export:** Pure data tokenizer/parser (no shell execution or `eval`) supporting multiline commands, quotes, `-X`, `-H`, `-d`, `-u`, `-G`, `-I`, `-L`, and `-k` warnings; POSIX-escaped cURL export with `{{var}}` preservation and secret masking.
- **Automated API Testing:** Zero-`eval` declarative assertion runner (`test()`, `expect(response.*)` with `toBe`, `toEqual`, `toContain`, `toHaveProperty`, `toBeGreaterThan`, `toBeLessThan`, `toBeTruthy`, `toBeFalsy`), prebuilt templates, and expandable pass/fail results.
- **API Documentation Generator:** Generate docs from collections or saved requests without inventing fake response examples; Markdown-safe preview, editing, reordering, Markdown/JSON/**OpenAPI 3.1.0** export, and revocable token-gated public share links (`/docs/share/:token`).

## Tech Stack

- **Frontend (`client/`):** React 19, Vite 6, Tailwind CSS v4, React Router DOM 7, Axios, Lucide React
- **Backend (`server/`):** Node.js (ES modules), Express 5, Mongoose 9, bcrypt, jsonwebtoken, cookie-parser, express-rate-limit, cors, dotenv
- **Database:** MongoDB / MongoDB Atlas

## Project Structure

```text
APIHub/
├── client/                  # React + Vite frontend (Vercel-ready via vercel.json)
│   ├── src/
│   │   ├── components/      # auth, collections, common, curl, docs, history, layout, request, response, ui
│   │   ├── context/         # AuthContext, EnvironmentContext, HistoryContext
│   │   ├── data/            # testTemplates.js, mockData.js
│   │   ├── hooks/           # useApiRequest.js
│   │   ├── pages/           # Lazy-loaded route pages
│   │   ├── services/        # api, auth, collection, savedRequest, environment, history, doc, curl, testRunner
│   │   ├── styles/          # global.css (Tailwind v4 theme & grid)
│   │   └── utils/           # docExporters, envInterpolation, historyStorage, jsonHighlight
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── server/                  # Node.js + Express backend (Render-ready)
│   ├── src/
│   │   ├── config/          # db.js
│   │   ├── controllers/     # auth, collection, savedRequest, environment, history, doc
│   │   ├── middleware/      # auth, csrf, rateLimit, validateObjectId, error
│   │   ├── models/          # User, Collection, SavedRequest, RequestHistory, Environment, ApiDoc
│   │   ├── routes/          # REST API route modules
│   │   ├── utils/           # AppError, authCookie, sanitize
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── SECURITY_AUDIT.md
├── TEST_REPORT.md
├── DEPLOYMENT_READINESS.md
├── FINAL_PROJECT_REVIEW.md
└── package.json
```

## Getting Started

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Environment Variables
Copy the example files and configure your values (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

*(PowerShell: `Copy-Item server/.env.example server/.env`)*

Required server variables (`server/.env`):
- `PORT` (default `5000`)
- `NODE_ENV` (`development` or `production`)
- `MONGODB_URI` (local MongoDB e.g. `mongodb://127.0.0.1:27017/apihub` or MongoDB Atlas connection string)
- `JWT_SECRET` (strong random secret, 16+ characters)
- `CLIENT_URL` (e.g. `http://localhost:5173`)

Frontend variable (`client/.env`):
- `VITE_API_BASE_URL` (e.g. `http://localhost:5000`)

### 3. Run Locally
```bash
# Terminal 1 — Backend
npm run dev:server

# Terminal 2 — Frontend
npm run dev:client
```

### 4. Run Unit Tests & Build
```bash
# Unit tests (cURL, zero-eval test runner, documentation exporters)
node --test client/src/services/__tests__/curl.test.js client/src/services/__tests__/testRunner.test.js client/src/utils/__tests__/docExporters.test.js

# Production frontend build
npm run build --prefix client
```
