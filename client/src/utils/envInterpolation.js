/**
 * Environment variable interpolation utility for APIHub.
 *
 * Syntax: {{variableName}}
 * Only matches valid identifier-like names so unrelated JSON braces are left untouched.
 * Never mutates the original request object or saved request documents.
 */

const VAR_REGEX = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_.-]*)\s*\}\}/g;

export function hasVariables(text) {
  if (typeof text !== "string" || !text.includes("{{")) return false;
  VAR_REGEX.lastIndex = 0;
  return VAR_REGEX.test(text);
}

/**
 * Builds a lookup map of ENABLED variables from the active environment,
 * overlaying any in-memory session values for secret variables.
 */
export function buildEnvVariableMap(environment, secretValues = {}) {
  const map = new Map();
  if (!environment || !Array.isArray(environment.variables)) return map;

  for (const row of environment.variables) {
    if (!row?.enabled) continue;
    const key = String(row.key || "").trim();
    if (!key) continue;

    if (row.isSecret) {
      const sessionVal = secretValues[key];
      if (sessionVal !== undefined && sessionVal !== "") {
        map.set(key, String(sessionVal));
      }
    } else {
      map.set(key, String(row.value ?? ""));
    }
  }

  return map;
}

/**
 * Replaces {{var}} placeholders inside a string using the supplied Map.
 * Returns both the resolved string and any unresolved variable names.
 */
export function resolveVariablesInText(text, variableMap) {
  if (typeof text !== "string" || !text.includes("{{")) {
    return { resolved: text ?? "", unresolved: [] };
  }

  const unresolvedSet = new Set();

  const resolved = text.replace(VAR_REGEX, (match, varName) => {
    if (variableMap.has(varName)) {
      return variableMap.get(varName);
    }
    unresolvedSet.add(varName);
    return match;
  });

  return {
    resolved,
    unresolved: Array.from(unresolvedSet),
  };
}

/**
 * Produces a resolved copy of a request configuration without mutating inputs.
 * Interpolates URL, enabled params, enabled headers, body, and auth fields.
 */
export function resolveRequestWithEnv(
  { url, params = [], headers = [], body = "", auth = null },
  environment,
  secretValues = {}
) {
  const variableMap = buildEnvVariableMap(environment, secretValues);
  const allUnresolved = new Set();

  const collect = (res) => {
    res.unresolved.forEach((name) => allUnresolved.add(name));
    return res.resolved;
  };

  const resolvedUrl = collect(resolveVariablesInText(url || "", variableMap));

  const resolvedParams = (params || []).map((row) => {
    if (!row?.enabled) return row;
    return {
      ...row,
      key: collect(resolveVariablesInText(row.key || "", variableMap)),
      value: collect(resolveVariablesInText(String(row.value ?? ""), variableMap)),
    };
  });

  const resolvedHeaders = (headers || []).map((row) => {
    if (!row?.enabled) return row;
    return {
      ...row,
      key: collect(resolveVariablesInText(row.key || "", variableMap)),
      value: collect(resolveVariablesInText(String(row.value ?? ""), variableMap)),
    };
  });

  const resolvedBody = collect(resolveVariablesInText(body || "", variableMap));

  const resolvedAuth = auth
    ? {
        ...auth,
        bearerToken:
          auth.type === "bearer"
            ? collect(resolveVariablesInText(auth.bearerToken || "", variableMap))
            : auth.bearerToken,
        basicUsername:
          auth.type === "basic"
            ? collect(resolveVariablesInText(auth.basicUsername || "", variableMap))
            : auth.basicUsername,
        basicPassword:
          auth.type === "basic"
            ? collect(resolveVariablesInText(auth.basicPassword || "", variableMap))
            : auth.basicPassword,
        apiKeyName:
          auth.type === "apikey"
            ? collect(resolveVariablesInText(auth.apiKeyName || "", variableMap))
            : auth.apiKeyName,
        apiKeyValue:
          auth.type === "apikey"
            ? collect(resolveVariablesInText(auth.apiKeyValue || "", variableMap))
            : auth.apiKeyValue,
      }
    : null;

  return {
    url: resolvedUrl,
    params: resolvedParams,
    headers: resolvedHeaders,
    body: resolvedBody,
    auth: resolvedAuth,
    unresolved: Array.from(allUnresolved),
  };
}
