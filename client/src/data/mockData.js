/**
 * Static placeholder data for the APIHub frontend UI preview.
 * No real API calls, persistence, or backend endpoints are used.
 */

export const WORKSPACES = [
  { id: "personal", name: "Personal Desk", role: "Owner" },
  { id: "commerce", name: "Commerce API", role: "Editor" },
  { id: "sandbox", name: "Sandbox Lab", role: "Owner" },
];

export const RECENT_REQUESTS = [
  {
    id: "req-1",
    method: "GET",
    name: "List Active Users",
    url: "https://api.apihub.dev/v1/users?status=active",
    status: 200,
    statusText: "200 OK",
    duration: "124 ms",
    modified: "2 mins ago",
    group: "Today",
    collection: "User Directory",
  },
  {
    id: "req-2",
    method: "POST",
    name: "Create Session Token",
    url: "https://api.apihub.dev/v1/auth/sessions",
    status: 201,
    statusText: "201 Created",
    duration: "218 ms",
    modified: "18 mins ago",
    group: "Today",
    collection: "Auth Service",
  },
  {
    id: "req-3",
    method: "PUT",
    name: "Update Workspace Profile",
    url: "https://api.apihub.dev/v1/workspaces/personal",
    status: 200,
    statusText: "200 OK",
    duration: "162 ms",
    modified: "1 hour ago",
    group: "Today",
    collection: "Workspace Core",
  },
  {
    id: "req-4",
    method: "DELETE",
    name: "Revoke Expired API Key",
    url: "https://api.apihub.dev/v1/keys/k_old_84f9",
    status: 204,
    statusText: "204 No Content",
    duration: "96 ms",
    modified: "3 hours ago",
    group: "Today",
    collection: "Auth Service",
  },
  {
    id: "req-5",
    method: "PATCH",
    name: "Toggle Webhook Delivery",
    url: "https://api.apihub.dev/v1/webhooks/wh_02",
    status: 200,
    statusText: "200 OK",
    duration: "145 ms",
    modified: "Yesterday",
    group: "Yesterday",
    collection: "Webhooks",
  },
  {
    id: "req-6",
    method: "GET",
    name: "Fetch Invoice Summary",
    url: "https://api.apihub.dev/v1/billing/invoices/inv_910",
    status: 404,
    statusText: "404 Not Found",
    duration: "88 ms",
    modified: "Yesterday",
    group: "Yesterday",
    collection: "Billing API",
  },
];

export const COLLECTIONS = [
  {
    id: "col-users",
    name: "User Directory",
    description: "Profiles, invitations, roles, and directory filtering endpoints.",
    count: 8,
    updated: "Updated 2m ago",
    tone: "sage",
    methods: ["GET", "POST", "PATCH"],
  },
  {
    id: "col-auth",
    name: "Auth Service",
    description: "Token issuance, session refresh, and API key lifecycle checks.",
    count: 6,
    updated: "Updated 18m ago",
    tone: "sun",
    methods: ["POST", "DELETE"],
  },
  {
    id: "col-billing",
    name: "Billing API",
    description: "Invoices, subscription tiers, and payment status webhooks.",
    count: 5,
    updated: "Updated 1d ago",
    tone: "sky",
    methods: ["GET", "POST", "PUT"],
  },
  {
    id: "col-webhooks",
    name: "Webhooks",
    description: "Event delivery logs, retry tests, and signature verification.",
    count: 5,
    updated: "Updated 2d ago",
    tone: "coral",
    methods: ["GET", "PATCH", "DELETE"],
  },
];

export const ENVIRONMENTS = [
  {
    id: "env-local",
    name: "Local Development",
    baseUrl: "http://localhost:5000/api",
    tone: "sage",
    variables: [
      { key: "BASE_URL", value: "http://localhost:5000/api", active: true },
      { key: "API_VERSION", value: "v1", active: true },
      { key: "AUTH_TOKEN", value: "local_dev_placeholder", active: false },
    ],
  },
  {
    id: "env-staging",
    name: "Staging Server",
    baseUrl: "https://staging.apihub.dev/v1",
    tone: "sun",
    variables: [
      { key: "BASE_URL", value: "https://staging.apihub.dev", active: true },
      { key: "API_VERSION", value: "v1", active: true },
      { key: "TIMEOUT_MS", value: "5000", active: true },
    ],
  },
  {
    id: "env-prod",
    name: "Production",
    baseUrl: "https://api.apihub.dev/v1",
    tone: "coral",
    variables: [
      { key: "BASE_URL", value: "https://api.apihub.dev", active: true },
      { key: "API_VERSION", value: "v1", active: true },
      { key: "READ_ONLY", value: "true", active: true },
    ],
  },
];

export const WORKSPACE_STATS = [
  {
    id: "total-requests",
    label: "Total Requests",
    value: "24",
    hint: "+4 drafted this week",
    tone: "sun",
  },
  {
    id: "collections",
    label: "Collections",
    value: "04",
    hint: "Across 3 workspaces",
    tone: "sky",
  },
  {
    id: "success-rate",
    label: "Successful Requests",
    value: "19",
    hint: "Last 24h preview",
    tone: "sage",
  },
];

export const DEFAULT_PARAMS = [
  { id: "p1", key: "status", value: "active", description: "Filter by account state", enabled: true },
  { id: "p2", key: "limit", value: "25", description: "Maximum records returned", enabled: true },
  { id: "p3", key: "page", value: "1", description: "Pagination offset index", enabled: false },
];

export const DEFAULT_HEADERS = [
  { id: "h1", key: "Accept", value: "application/json", description: "Expected response format", enabled: true },
  { id: "h2", key: "Content-Type", value: "application/json", description: "Payload MIME type", enabled: true },
  { id: "h3", key: "X-Client", value: "APIHub-UI/0.2", description: "Preview client header", enabled: true },
];

export const PLACEHOLDER_RESPONSE_BODY = `{
  "status": "placeholder",
  "message": "No live request was executed.",
  "note": "APIHub is currently in Frontend UI Preview mode.",
  "preview": {
    "service": "apihub-desk",
    "items": 2,
    "readyForBackend": true
  }
}`;

export const PLACEHOLDER_RESPONSE_HEADERS = [
  { key: "content-type", value: "application/json; charset=utf-8" },
  { key: "x-preview-mode", value: "static-ui" },
  { key: "cache-control", value: "no-store" },
];

export const PLACEHOLDER_RESPONSE_COOKIES = [
  { name: "apihub_ui", value: "stationery_preview", domain: "localhost", path: "/" },
];
