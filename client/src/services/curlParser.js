/**
 * Pure data parser for cURL commands.
 *
 * Security guarantee:
 * - Parses cURL syntax strictly as text/data.
 * - Never executes shell commands, never calls eval/exec/spawn.
 * - Reports unrecognised flags instead of silently discarding them.
 * - Flags credentials, sensitive headers, and `-k/--insecure` with warnings.
 */

const KNOWN_HTTP_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);
const SENSITIVE_HEADER_NAMES = new Set([
  "authorization",
  "proxy-authorization",
  "cookie",
  "x-api-key",
  "api-key",
]);

/**
 * Tokenizes a shell-like cURL command string handling:
 * - backslash line continuations (`\\\n` / `\\\r\n`)
 * - single quotes `'...'` (literal)
 * - double quotes `"..."` (escaped quotes, backslashes, \n, \t)
 * - backslash-escaped characters outside quotes
 */
export function tokenizeCurl(input) {
  const normalized = String(input || "").replace(/\\\r?\n/g, " ");
  const tokens = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  let hasToken = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];

    if (inSingle) {
      if (ch === "'") {
        inSingle = false;
      } else {
        current += ch;
      }
      hasToken = true;
      continue;
    }

    if (inDouble) {
      if (ch === "\\" && i + 1 < normalized.length) {
        const next = normalized[i + 1];
        if (next === '"' || next === "\\" || next === "$" || next === "`") {
          current += next;
          i++;
        } else if (next === "n") {
          current += "\n";
          i++;
        } else if (next === "t") {
          current += "\t";
          i++;
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        inDouble = false;
      } else {
        current += ch;
      }
      hasToken = true;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      hasToken = true;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      hasToken = true;
      continue;
    }

    if (ch === "\\" && i + 1 < normalized.length) {
      current += normalized[i + 1];
      i++;
      hasToken = true;
      continue;
    }

    if (/\s/.test(ch)) {
      if (hasToken) {
        tokens.push(current);
        current = "";
        hasToken = false;
      }
      continue;
    }

    current += ch;
    hasToken = true;
  }

  if (inSingle || inDouble) {
    return {
      ok: false,
      error: "Unclosed quote detected in cURL command.",
      tokens: [],
    };
  }

  if (hasToken) {
    tokens.push(current);
  }

  return { ok: true, tokens };
}

function decodeBase64Safe(str) {
  try {
    if (typeof atob === "function") {
      return atob(str);
    }
    return Buffer.from(str, "base64").toString("utf8");
  } catch {
    return "";
  }
}

/**
 * Splits query parameters out of a URL string while preserving {{variables}}.
 */
function extractUrlAndParams(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  const qIndex = trimmed.indexOf("?");
  if (qIndex === -1) {
    return { baseUrl: trimmed, params: [] };
  }

  const baseUrl = trimmed.slice(0, qIndex);
  const queryPart = trimmed.slice(qIndex + 1).split("#")[0];
  if (!queryPart) {
    return { baseUrl, params: [] };
  }

  const params = [];
  for (const pair of queryPart.split("&")) {
    if (!pair) continue;
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) {
      params.push({
        id: `p-imp-${params.length + 1}`,
        key: decodeURIComponent(pair),
        value: "",
        enabled: true,
      });
    } else {
      const k = pair.slice(0, eqIndex);
      const v = pair.slice(eqIndex + 1);
      params.push({
        id: `p-imp-${params.length + 1}`,
        key: safeDecode(k),
        value: safeDecode(v),
        enabled: true,
      });
    }
  }

  return { baseUrl, params };
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch {
    return value;
  }
}

/**
 * Parses a cURL command into an APIHub request configuration object.
 */
export function parseCurlCommand(rawInput) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) {
    return { ok: false, error: "Please paste a cURL command to parse." };
  }

  const tokenized = tokenizeCurl(trimmed);
  if (!tokenized.ok) {
    return { ok: false, error: tokenized.error };
  }

  const tokens = tokenized.tokens;
  if (tokens.length === 0 || tokens[0].toLowerCase() !== "curl") {
    return {
      ok: false,
      error: 'Command must start with "curl".',
    };
  }

  let method = null;
  let url = "";
  let forceGet = false;
  const headers = [];
  const dataParts = [];
  const warnings = [];
  const unsupportedOptions = [];
  const auth = {
    type: "none",
    bearerToken: "",
    basicUsername: "",
    basicPassword: "",
    apiKeyName: "X-API-Key",
    apiKeyValue: "",
    apiKeyIn: "header",
  };

  let sensitiveDetected = false;

  const consumeValue = (idx, flag) => {
    if (idx + 1 >= tokens.length) {
      return { ok: false, error: `Option "${flag}" requires a value.` };
    }
    return { ok: true, value: tokens[idx + 1] };
  };

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i];

    // -X / --request
    if (token === "-X" || token === "--request") {
      const val = consumeValue(i, token);
      if (!val.ok) return val;
      method = val.value.toUpperCase();
      i++;
      continue;
    }
    if (token.startsWith("-X") && token.length > 2 && !token.startsWith("--")) {
      method = token.slice(2).toUpperCase();
      continue;
    }

    // --url
    if (token === "--url") {
      const val = consumeValue(i, token);
      if (!val.ok) return val;
      url = val.value;
      i++;
      continue;
    }

    // -H / --header
    if (token === "-H" || token === "--header") {
      const val = consumeValue(i, token);
      if (!val.ok) return val;
      i++;

      const colonIndex = val.value.indexOf(":");
      if (colonIndex === -1) {
        warnings.push(`Ignored malformed header without colon: "${val.value}".`);
        continue;
      }

      const key = val.value.slice(0, colonIndex).trim();
      const value = val.value.slice(colonIndex + 1).trim();
      const lowerKey = key.toLowerCase();

      if (SENSITIVE_HEADER_NAMES.has(lowerKey)) {
        sensitiveDetected = true;
      }

      if (lowerKey === "authorization") {
        if (/^bearer\s+/i.test(value)) {
          auth.type = "bearer";
          auth.bearerToken = value.replace(/^bearer\s+/i, "").trim();
          continue;
        }
        if (/^basic\s+/i.test(value)) {
          const decoded = decodeBase64Safe(value.replace(/^basic\s+/i, "").trim());
          const sep = decoded.indexOf(":");
          auth.type = "basic";
          auth.basicUsername = sep === -1 ? decoded : decoded.slice(0, sep);
          auth.basicPassword = sep === -1 ? "" : decoded.slice(sep + 1);
          continue;
        }
      }

      if (lowerKey === "x-api-key" || lowerKey === "api-key") {
        auth.type = "apikey";
        auth.apiKeyName = key;
        auth.apiKeyValue = value;
        auth.apiKeyIn = "header";
        continue;
      }

      headers.push({
        id: `h-imp-${headers.length + 1}`,
        key,
        value,
        enabled: true,
      });
      continue;
    }

    // -d / --data / --data-raw / --data-binary
    if (
      token === "-d" ||
      token === "--data" ||
      token === "--data-raw" ||
      token === "--data-binary"
    ) {
      const val = consumeValue(i, token);
      if (!val.ok) return val;
      dataParts.push(val.value);
      i++;
      continue;
    }

    // -u / --user
    if (token === "-u" || token === "--user") {
      const val = consumeValue(i, token);
      if (!val.ok) return val;
      i++;
      sensitiveDetected = true;
      const sep = val.value.indexOf(":");
      auth.type = "basic";
      auth.basicUsername = sep === -1 ? val.value : val.value.slice(0, sep);
      auth.basicPassword = sep === -1 ? "" : val.value.slice(sep + 1);
      continue;
    }

    // -G / --get
    if (token === "-G" || token === "--get") {
      forceGet = true;
      continue;
    }

    // -I / --head
    if (token === "-I" || token === "--head") {
      method = "HEAD";
      warnings.push("HEAD method detected. APIHub's request builder primarily supports GET, POST, PUT, PATCH, and DELETE.");
      continue;
    }

    // -L / --location
    if (token === "-L" || token === "--location") {
      warnings.push("Follow redirects (-L/--location) is handled automatically by the browser Fetch API.");
      continue;
    }

    // -k / --insecure
    if (token === "-k" || token === "--insecure") {
      warnings.push(
        "Security warning: -k/--insecure cannot disable TLS verification in browser Fetch requests. HTTPS certificates will still be verified."
      );
      continue;
    }

    // Unknown flags must NEVER be silently discarded
    if (token.startsWith("-")) {
      unsupportedOptions.push(token);
      continue;
    }

    // Positional URL
    if (!url) {
      url = token;
    } else {
      warnings.push(`Additional positional argument ignored: "${token}".`);
    }
  }

  if (unsupportedOptions.length > 0) {
    return {
      ok: false,
      error: `Unsupported cURL option(s): ${unsupportedOptions.join(", ")}. Remove or adjust them before importing.`,
      unsupportedOptions,
    };
  }

  if (!url) {
    return { ok: false, error: "No request URL found in the cURL command." };
  }

  const { baseUrl, params } = extractUrlAndParams(url);

  // If -G/--get was specified, move -d data parts into query parameters
  let body = "";
  if (forceGet) {
    method = "GET";
    for (const part of dataParts) {
      const eq = part.indexOf("=");
      if (eq === -1) {
        params.push({
          id: `p-imp-${params.length + 1}`,
          key: part,
          value: "",
          enabled: true,
        });
      } else {
        params.push({
          id: `p-imp-${params.length + 1}`,
          key: safeDecode(part.slice(0, eq)),
          value: safeDecode(part.slice(eq + 1)),
          enabled: true,
        });
      }
    }
  } else {
    body = dataParts.join("&");
    if (!method) {
      method = body ? "POST" : "GET";
    }
  }

  if (!KNOWN_HTTP_METHODS.has(method)) {
    return {
      ok: false,
      error: `Unsupported HTTP method "${method}".`,
    };
  }

  if (sensitiveDetected) {
    warnings.push(
      "Credentials or sensitive headers were detected. They will be kept in memory only and never saved to localStorage or history."
    );
  }

  return {
    ok: true,
    request: {
      method,
      url: baseUrl,
      params,
      headers,
      body,
      auth,
    },
    warnings,
    unsupportedOptions: [],
  };
}
