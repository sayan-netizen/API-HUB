const SENSITIVE_QUERY_KEYS = new Set([
  "api_key",
  "apikey",
  "x-api-key",
  "token",
  "access_token",
  "auth",
  "authorization",
  "secret",
  "password",
  "passwd",
  "client_secret",
]);

const SENSITIVE_HEADER_KEYS = new Set([
  "authorization",
  "proxy-authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "api-key",
]);

/**
 * Strips known sensitive query parameters from a URL before persistence.
 */
export function sanitizeUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

/**
 * Filters out sensitive headers so tokens/cookies/keys are never stored.
 */
export function sanitizeHeaders(headers) {
  if (!Array.isArray(headers)) return [];
  return headers
    .filter((h) => h && typeof h === "object")
    .map((h) => ({
      key: String(h.key || "").trim().slice(0, 128),
      value: String(h.value ?? "").slice(0, 2048),
      enabled: Boolean(h.enabled ?? true),
    }))
    .filter((h) => !SENSITIVE_HEADER_KEYS.has(h.key.toLowerCase()));
}

/**
 * Sanitizes key-value query parameter rows.
 */
export function sanitizeParams(params) {
  if (!Array.isArray(params)) return [];
  return params
    .filter((p) => p && typeof p === "object")
    .map((p) => ({
      key: String(p.key || "").trim().slice(0, 128),
      value: String(p.value ?? "").slice(0, 2048),
      enabled: Boolean(p.enabled ?? true),
    }));
}

/**
 * Strips plaintext secrets from auth configuration.
 * Only non-sensitive metadata is persisted.
 */
export function sanitizeAuthConfig(auth) {
  const allowedTypes = new Set(["none", "bearer", "basic", "apikey"]);
  const type = allowedTypes.has(auth?.type) ? auth.type : "none";

  return {
    type,
    apiKeyName:
      type === "apikey" ? String(auth?.apiKeyName || "").trim().slice(0, 128) : "",
    apiKeyIn:
      type === "apikey" && auth?.apiKeyIn === "query" ? "query" : "header",
  };
}

/**
 * Escapes special RegExp characters to prevent ReDoS/regex injection on search filters.
 */
export function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export { SENSITIVE_HEADER_KEYS };
