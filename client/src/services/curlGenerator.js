import { methodSupportsBody } from "./requestService.js";
import { buildEnvVariableMap, resolveVariablesInText } from "../utils/envInterpolation.js";

/**
 * Safely escapes a value inside POSIX single quotes for terminal cURL commands.
 */
function shellQuote(value) {
  const str = String(value ?? "");
  return `'${str.replace(/'/g, "'\\''")}'`;
}

function buildUrlWithParams(baseUrl, params = []) {
  const enabled = (params || []).filter((p) => p?.enabled && String(p.key || "").trim());
  if (enabled.length === 0) return baseUrl;

  const separator = baseUrl.includes("?") ? "&" : "?";
  const query = enabled
    .map((p) => {
      const k = encodeURIComponent(String(p.key).trim());
      const v = String(p.value ?? "");
      // Keep {{var}} readable when preserving variables
      const encodedV = v.includes("{{") ? v : encodeURIComponent(v);
      return `${k}=${encodedV}`;
    })
    .join("&");

  return `${baseUrl}${separator}${query}`;
}

/**
 * Generates a valid, properly escaped multiline cURL command from the active request.
 *
 * Security defaults:
 * - Preserves {{variable}} references when `mode === "preserve"`.
 * - Masks secret auth tokens/keys unless `includeSecrets === true`.
 */
export function generateCurlCommand(
  { method = "GET", url = "", params = [], headers = [], body = "", auth = null },
  {
    mode = "preserve",
    environment = null,
    secretValues = {},
    includeSecrets = false,
  } = {}
) {
  const warnings = [];
  let hasSecrets = false;

  const varMap =
    mode === "resolve"
      ? buildEnvVariableMap(environment, includeSecrets ? secretValues : {})
      : null;

  const maybeResolve = (text) => {
    if (mode !== "resolve" || !varMap) return text;
    return resolveVariablesInText(text, varMap).resolved;
  };

  const upperMethod = method.toUpperCase();
  const baseUrl = maybeResolve(String(url || "").trim());

  const resolvedParams = (params || []).map((p) => ({
    ...p,
    key: maybeResolve(p.key || ""),
    value: maybeResolve(String(p.value ?? "")),
  }));

  let fullUrl = buildUrlWithParams(baseUrl, resolvedParams);

  const headerLines = [];
  const lines = [];
  const methodFlag = upperMethod !== "GET" ? ` -X ${upperMethod}` : "";

  // Headers
  let hasContentType = false;
  for (const h of headers || []) {
    if (!h?.enabled) continue;
    const key = maybeResolve(String(h.key || "").trim());
    if (!key) continue;
    const lowerKey = key.toLowerCase();
    if (lowerKey === "content-type") hasContentType = true;

    let value = maybeResolve(String(h.value ?? ""));
    if (
      (lowerKey === "authorization" || lowerKey === "x-api-key" || lowerKey === "cookie") &&
      value
    ) {
      hasSecrets = true;
      if (!includeSecrets) {
        value = "<REDACTED>";
      }
    }

    headerLines.push(`  -H ${shellQuote(`${key}: ${value}`)}`);
  }

  // Auth configuration
  if (auth?.type === "bearer" && auth.bearerToken) {
    hasSecrets = true;
    const token = includeSecrets ? maybeResolve(auth.bearerToken) : "YOUR_TOKEN";
    headerLines.push(`  -H ${shellQuote(`Authorization: Bearer ${token}`)}`);
  } else if (auth?.type === "basic" && (auth.basicUsername || auth.basicPassword)) {
    hasSecrets = true;
    if (includeSecrets) {
      const user = maybeResolve(auth.basicUsername || "");
      const pass = maybeResolve(auth.basicPassword || "");
      headerLines.push(`  -u ${shellQuote(`${user}:${pass}`)}`);
    } else {
      headerLines.push(`  -u ${shellQuote("USERNAME:PASSWORD")}`);
    }
  } else if (auth?.type === "apikey" && auth.apiKeyName && auth.apiKeyValue) {
    hasSecrets = true;
    if (auth.apiKeyIn === "query") {
      const keyName = encodeURIComponent(String(maybeResolve(auth.apiKeyName)).trim());
      const keyVal = includeSecrets
        ? encodeURIComponent(String(maybeResolve(auth.apiKeyValue)))
        : "YOUR_API_KEY";
      const sep = fullUrl.includes("?") ? "&" : "?";
      fullUrl = `${fullUrl}${sep}${keyName}=${keyVal}`;
      if (!includeSecrets) {
        warnings.push("API Key query parameter was masked by default.");
      }
    } else {
      const keyVal = includeSecrets ? maybeResolve(auth.apiKeyValue) : "YOUR_API_KEY";
      headerLines.push(`  -H ${shellQuote(`${auth.apiKeyName}: ${keyVal}`)}`);
    }
  }

  lines.push(`curl${methodFlag} ${shellQuote(fullUrl)}`);
  lines.push(...headerLines);

  // Body
  if (methodSupportsBody(upperMethod) && String(body || "").trim().length > 0) {
    const resolvedBody = maybeResolve(String(body).trim());
    if (!hasContentType) {
      lines.push(`  -H ${shellQuote("Content-Type: application/json")}`);
    }
    lines.push(`  -d ${shellQuote(resolvedBody)}`);
  }

  if (hasSecrets && includeSecrets) {
    warnings.push("Warning: Exported command includes sensitive credentials in plaintext.");
  } else if (hasSecrets) {
    warnings.push("Sensitive credentials were masked. Enable 'Include secrets' only when copying to a trusted environment.");
  }

  const command = lines.join(" \\\n");

  return { command, warnings, hasSecrets };
}
