/**
 * Browser Fetch-based HTTP request execution engine for APIHub.
 * Completely decoupled from React UI components.
 *
 * Security note:
 * - Credentials (Bearer, Basic, API Key) are only used in-memory for the active request.
 * - `sanitizedUrl` excludes any auth query parameter so callers never persist credentials.
 */

const METHODS_WITH_BODY = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function methodSupportsBody(method) {
  return METHODS_WITH_BODY.has((method || "").toUpperCase());
}

/**
 * Validates that a URL is well-formed and uses http/https.
 */
export function parseAndValidateUrl(rawUrl) {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) {
    return { ok: false, error: "Please enter a request URL before sending." };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: `"${trimmed}" is not a valid URL. Include the full protocol, e.g. https://api.github.com/users/octocat`,
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      error: `Unsupported protocol "${parsed.protocol}". Only http:// and https:// URLs are supported in the browser.`,
    };
  }

  return { ok: true, url: parsed };
}

/**
 * Builds the request URL preserving existing query params and applying
 * enabled Params rows. Optionally appends an API Key query param.
 */
export function buildRequestUrl(rawUrl, params = [], auth = null) {
  const validation = parseAndValidateUrl(rawUrl);
  if (!validation.ok) return validation;

  const sanitizedUrlObj = new URL(validation.url.toString());

  for (const row of params) {
    if (!row?.enabled) continue;
    const key = (row.key || "").trim();
    if (!key) continue;
    sanitizedUrlObj.searchParams.set(key, row.value ?? "");
  }

  const finalUrlObj = new URL(sanitizedUrlObj.toString());

  if (
    auth?.type === "apikey" &&
    auth?.apiKeyIn === "query" &&
    (auth?.apiKeyName || "").trim() &&
    (auth?.apiKeyValue || "") !== ""
  ) {
    finalUrlObj.searchParams.set(auth.apiKeyName.trim(), auth.apiKeyValue);
  }

  return {
    ok: true,
    finalUrl: finalUrlObj.toString(),
    sanitizedUrl: sanitizedUrlObj.toString(),
  };
}

/**
 * Validates JSON text when non-empty.
 */
export function validateJsonBody(rawBody) {
  const trimmed = (rawBody || "").trim();
  if (!trimmed) {
    return { ok: true, isEmpty: true, formatted: "" };
  }

  try {
    const parsed = JSON.parse(trimmed);
    return {
      ok: true,
      isEmpty: false,
      parsed,
      formatted: JSON.stringify(parsed, null, 2),
    };
  } catch (err) {
    return {
      ok: false,
      error: err.message || "Invalid JSON syntax.",
    };
  }
}

/**
 * UTF-8 safe base64 encoder for HTTP Basic Auth.
 */
function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

/**
 * Builds the outgoing Headers object from custom headers + in-memory auth.
 */
export function buildHeaders(headerRows = [], auth = null, hasJsonBody = false) {
  const headers = new Headers();
  let hasContentType = false;

  for (const row of headerRows) {
    if (!row?.enabled) continue;
    const key = (row.key || "").trim();
    if (!key) continue;
    if (key.toLowerCase() === "content-type") {
      hasContentType = true;
    }
    try {
      headers.set(key, row.value ?? "");
    } catch {
      // Ignore invalid header names/values that Fetch forbids
    }
  }

  if (hasJsonBody && !hasContentType) {
    headers.set("Content-Type", "application/json");
  }

  if (auth?.type === "bearer" && (auth.bearerToken || "").trim()) {
    headers.set("Authorization", `Bearer ${auth.bearerToken.trim()}`);
  } else if (auth?.type === "basic" && (auth.basicUsername || auth.basicPassword)) {
    const encoded = toBase64(`${auth.basicUsername || ""}:${auth.basicPassword || ""}`);
    headers.set("Authorization", `Basic ${encoded}`);
  } else if (
    auth?.type === "apikey" &&
    auth?.apiKeyIn !== "query" &&
    (auth.apiKeyName || "").trim() &&
    (auth.apiKeyValue || "") !== ""
  ) {
    headers.set(auth.apiKeyName.trim(), auth.apiKeyValue);
  }

  return headers;
}

/**
 * Formats byte count into a compact human-readable label.
 */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Executes an HTTP request via browser Fetch API.
 */
export async function executeRequest({
  method = "GET",
  url,
  params = [],
  headers: headerRows = [],
  body = "",
  auth = null,
  signal,
}) {
  const upperMethod = method.toUpperCase();

  // 1. Build & validate URL
  const urlResult = buildRequestUrl(url, params, auth);
  if (!urlResult.ok) {
    return {
      outcome: "invalid-url",
      error: urlResult.error,
    };
  }

  // 2. Validate JSON body for body-capable methods
  const supportsBody = methodSupportsBody(upperMethod);
  let outgoingBody = undefined;
  let hasJsonBody = false;

  if (supportsBody && (body || "").trim().length > 0) {
    const jsonCheck = validateJsonBody(body);
    if (!jsonCheck.ok) {
      return {
        outcome: "invalid-json",
        error: `Invalid JSON body: ${jsonCheck.error}`,
      };
    }
    outgoingBody = body.trim();
    hasJsonBody = true;
  }

  // 3. Build headers
  const headers = buildHeaders(headerRows, auth, hasJsonBody);

  // 4. Execute Fetch
  const startTime = performance.now();
  try {
    const response = await fetch(urlResult.finalUrl, {
      method: upperMethod,
      headers,
      body: outgoingBody,
      signal,
    });

    const elapsedMs = Math.max(0, Math.round(performance.now() - startTime));

    const responseHeaders = [];
    response.headers.forEach((value, key) => {
      responseHeaders.push({ key, value });
    });

    const contentType = response.headers.get("content-type") || "";
    const contentLengthHeader = response.headers.get("content-length");

    // Read body safely (204/205 responses have empty body)
    const rawText =
      response.status === 204 || response.status === 205
        ? ""
        : await response.text();

    const sizeBytes = contentLengthHeader
      ? Number.parseInt(contentLengthHeader, 10) || new Blob([rawText]).size
      : new Blob([rawText]).size;

    let isJson = false;
    let prettyJson = null;
    if (rawText.trim().length > 0) {
      const looksLikeJson =
        contentType.toLowerCase().includes("application/json") ||
        contentType.toLowerCase().includes("+json") ||
        rawText.trim().startsWith("{") ||
        rawText.trim().startsWith("[");

      if (looksLikeJson) {
        try {
          const parsed = JSON.parse(rawText);
          isJson = true;
          prettyJson = JSON.stringify(parsed, null, 2);
        } catch {
          isJson = false;
        }
      }
    }

    // Attempt to read cookie header if server exposes it (browsers usually hide Set-Cookie)
    const setCookieHeader = response.headers.get("set-cookie");
    const cookies = setCookieHeader
      ? [{ raw: setCookieHeader }]
      : [];

    const outcome = response.ok ? "success" : "http-error";

    return {
      outcome,
      sanitizedUrl: urlResult.sanitizedUrl,
      response: {
        status: response.status,
        statusText: response.statusText || (response.ok ? "OK" : "Error"),
        duration: elapsedMs,
        sizeBytes,
        contentType,
        rawText,
        isJson,
        prettyJson,
        isEmpty: rawText.length === 0,
        headers: responseHeaders,
        cookies,
      },
    };
  } catch (err) {
    const elapsedMs = Math.max(0, Math.round(performance.now() - startTime));

    if (err?.name === "AbortError") {
      return {
        outcome: "aborted",
        duration: elapsedMs,
        error: "Request was cancelled before completing.",
      };
    }

    // Browser Fetch throws TypeError on CORS blocks, DNS failures, offline, or TLS issues.
    return {
      outcome: "network-error",
      duration: elapsedMs,
      error:
        "Network error or request blocked by CORS. Check your internet connection, verify the URL is reachable, and confirm the target server permits browser cross-origin access (Access-Control-Allow-Origin).",
      details: err?.message || "Failed to fetch",
    };
  }
}
