/**
 * Safe, zero-eval declarative API test runner for APIHub.
 *
 * Security guarantee:
 * - Does NOT use eval(), new Function(), or execute arbitrary JavaScript.
 * - Parses test("name", () => { expect(response.<path>).<matcher>(<literal>); }) strictly as data.
 * - Blocks access to globals (window, document, fetch, cookies, localStorage, secrets).
 * - Blocks prototype-chain property names (__proto__, constructor, prototype).
 * - Enforces script size, test count, and execution time limits.
 */

const MAX_SCRIPT_LENGTH = 50_000;
const MAX_TESTS = 100;
const DEFAULT_TIMEOUT_MS = 500;
const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const SUPPORTED_MATCHERS = new Set([
  "toBe",
  "toEqual",
  "toContain",
  "toHaveProperty",
  "toBeGreaterThan",
  "toBeLessThan",
  "toBeTruthy",
  "toBeFalsy",
]);

/**
 * Strips single-line `//` comments outside string literals.
 */
function stripComments(source) {
  let out = "";
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === "\\" && next !== undefined) {
        out += next;
        i++;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === "\\" && next !== undefined) {
        out += next;
        i++;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      out += ch;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      out += ch;
      continue;
    }
    if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i++;
      out += "\n";
      continue;
    }

    out += ch;
  }

  return out;
}

/**
 * Safely parses a JSON-like literal argument (string, number, boolean, null, object, array).
 */
function parseLiteral(raw) {
  const trimmed = String(raw || "").trim();
  if (trimmed === "") return { ok: true, value: undefined };
  if (trimmed === "undefined") return { ok: true, value: undefined };
  if (trimmed === "null") return { ok: true, value: null };
  if (trimmed === "true") return { ok: true, value: true };
  if (trimmed === "false") return { ok: true, value: false };

  // Number
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return { ok: true, value: Number(trimmed) };
  }

  // Single-quoted string
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    const inner = trimmed.slice(1, -1).replace(/\\'/g, "'").replace(/\\\\/g, "\\");
    return { ok: true, value: inner };
  }

  // Valid JSON (double-quoted strings, objects, arrays)
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch {
    return {
      ok: false,
      error: `Expected a literal value (string, number, boolean, null, array, or JSON object), got: ${trimmed}`,
    };
  }
}

/**
 * Resolves a controlled path starting with `response` safely without prototype traversal.
 * Examples:
 * - response.status
 * - response.data.user.name
 * - response.data[0].id
 * - response.headers["content-type"]
 */
export function resolveResponsePath(pathExpr, safeResponse) {
  const trimmed = String(pathExpr || "").trim();
  if (!trimmed.startsWith("response")) {
    return {
      ok: false,
      error: `Only "response.*" expressions are permitted in this sandbox (got "${trimmed}").`,
    };
  }

  if (trimmed === "response") {
    return { ok: true, value: safeResponse, exists: true };
  }

  const rest = trimmed.slice("response".length);
  const segments = [];
  let i = 0;

  while (i < rest.length) {
    if (rest[i] === ".") {
      i++;
      const start = i;
      while (i < rest.length && /[a-zA-Z0-9_$-]/.test(rest[i])) i++;
      const key = rest.slice(start, i);
      if (!key) {
        return { ok: false, error: `Invalid property access in "${trimmed}".` };
      }
      segments.push(key);
      continue;
    }

    if (rest[i] === "[") {
      i++;
      const close = rest.indexOf("]", i);
      if (close === -1) {
        return { ok: false, error: `Unclosed bracket in "${trimmed}".` };
      }
      const rawKey = rest.slice(i, close).trim();
      i = close + 1;

      if (/^\d+$/.test(rawKey)) {
        segments.push(Number(rawKey));
      } else if (
        (rawKey.startsWith('"') && rawKey.endsWith('"')) ||
        (rawKey.startsWith("'") && rawKey.endsWith("'"))
      ) {
        segments.push(rawKey.slice(1, -1));
      } else {
        return { ok: false, error: `Invalid bracket key "${rawKey}" in "${trimmed}".` };
      }
      continue;
    }

    return { ok: false, error: `Unsupported syntax in expression "${trimmed}".` };
  }

  let current = safeResponse;
  for (const seg of segments) {
    if (typeof seg === "string" && BLOCKED_KEYS.has(seg)) {
      return { ok: false, error: `Access to "${seg}" is blocked.` };
    }
    if (current === null || current === undefined) {
      return { ok: true, value: undefined, exists: false };
    }
    if (typeof current !== "object" && typeof current !== "string") {
      return { ok: true, value: undefined, exists: false };
    }
    if (typeof seg === "string" && !(seg in current) && seg !== "length") {
      return { ok: true, value: undefined, exists: false };
    }
    current = current[seg];
  }

  return { ok: true, value: current, exists: current !== undefined };
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;

  return keysA.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
}

function formatVal(val) {
  if (val === undefined) return "undefined";
  if (typeof val === "string") return JSON.stringify(val);
  try {
    const s = JSON.stringify(val);
    return s.length > 80 ? `${s.slice(0, 77)}...` : s;
  } catch {
    return String(val);
  }
}

function evaluateMatcher(actual, matcher, expected) {
  switch (matcher) {
    case "toBe":
      return Object.is(actual, expected)
        ? { pass: true }
        : { pass: false, message: `Expected ${formatVal(actual)} to be ${formatVal(expected)}.` };

    case "toEqual":
      return deepEqual(actual, expected)
        ? { pass: true }
        : { pass: false, message: `Expected ${formatVal(actual)} to equal ${formatVal(expected)}.` };

    case "toContain":
      if (typeof actual === "string") {
        return actual.includes(String(expected))
          ? { pass: true }
          : { pass: false, message: `Expected string ${formatVal(actual)} to contain ${formatVal(expected)}.` };
      }
      if (Array.isArray(actual)) {
        return actual.some((item) => deepEqual(item, expected))
          ? { pass: true }
          : { pass: false, message: `Expected array ${formatVal(actual)} to contain ${formatVal(expected)}.` };
      }
      return {
        pass: false,
        message: `Expected a string or array for toContain(), got ${typeof actual}.`,
      };

    case "toHaveProperty": {
      if (typeof expected !== "string" || !expected) {
        return { pass: false, message: "toHaveProperty() requires a non-empty property name string." };
      }
      if (actual === null || typeof actual !== "object") {
        return {
          pass: false,
          message: `Expected an object with property "${expected}", got ${formatVal(actual)}.`,
        };
      }
      const key = expected;
      if (BLOCKED_KEYS.has(key)) {
        return { pass: false, message: `Property "${key}" cannot be inspected.` };
      }
      const found =
        Object.prototype.hasOwnProperty.call(actual, key) ||
        Object.prototype.hasOwnProperty.call(actual, key.toLowerCase());
      return found
        ? { pass: true }
        : { pass: false, message: `Expected object to have property "${key}".` };
    }

    case "toBeGreaterThan":
      return typeof actual === "number" && actual > Number(expected)
        ? { pass: true }
        : { pass: false, message: `Expected ${formatVal(actual)} to be greater than ${formatVal(expected)}.` };

    case "toBeLessThan":
      return typeof actual === "number" && actual < Number(expected)
        ? { pass: true }
        : { pass: false, message: `Expected ${formatVal(actual)} to be less than ${formatVal(expected)}.` };

    case "toBeTruthy":
      return Boolean(actual)
        ? { pass: true }
        : { pass: false, message: `Expected ${formatVal(actual)} to be truthy.` };

    case "toBeFalsy":
      return !actual
        ? { pass: true }
        : { pass: false, message: `Expected ${formatVal(actual)} to be falsy.` };

    default:
      return { pass: false, message: `Unsupported assertion matcher "${matcher}".` };
  }
}

/**
 * Parses `expect(<path>).<matcher>(<arg>);` statements inside a test body.
 */
function parseAssertions(bodySource) {
  const assertions = [];
  const expectRegex = /expect\(\s*([^)]+?)\s*\)\s*\.\s*([a-zA-Z]+)\s*\(([\s\S]*?)\)\s*;?/g;
  let match;

  while ((match = expectRegex.exec(bodySource)) !== null) {
    const [, expr, matcher, rawArg] = match;
    if (!SUPPORTED_MATCHERS.has(matcher)) {
      return {
        ok: false,
        error: `Unsupported assertion "${matcher}()". Allowed: ${Array.from(SUPPORTED_MATCHERS).join(", ")}.`,
      };
    }
    const parsedArg = parseLiteral(rawArg);
    if (!parsedArg.ok) {
      return { ok: false, error: parsedArg.error };
    }
    assertions.push({
      expr: expr.trim(),
      matcher,
      expected: parsedArg.value,
    });
  }

  return { ok: true, assertions };
}

/**
 * Extracts `test("name", () => { ... });` blocks safely with balanced brace matching.
 */
function parseTestBlocks(script) {
  const cleaned = stripComments(script);
  const tests = [];
  const headerRegex = /test\(\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')\s*,\s*(?:async\s*)?(?:\(\s*\)\s*=>|function\s*\(\s*\))\s*\{/g;
  let match;

  while ((match = headerRegex.exec(cleaned)) !== null) {
    if (tests.length >= MAX_TESTS) {
      return { ok: false, error: `Maximum of ${MAX_TESTS} tests exceeded.` };
    }

    const name = match[1] ?? match[2] ?? "Unnamed test";
    const bodyStart = headerRegex.lastIndex;

    let depth = 1;
    let i = bodyStart;
    let inSingle = false;
    let inDouble = false;

    while (i < cleaned.length && depth > 0) {
      const ch = cleaned[i];
      if (inSingle) {
        if (ch === "\\") i++;
        else if (ch === "'") inSingle = false;
      } else if (inDouble) {
        if (ch === "\\") i++;
        else if (ch === '"') inDouble = false;
      } else {
        if (ch === "'") inSingle = true;
        else if (ch === '"') inDouble = true;
        else if (ch === "{") depth++;
        else if (ch === "}") depth--;
      }
      i++;
    }

    if (depth !== 0) {
      return { ok: false, error: `Unclosed brace in test "${name}".` };
    }

    const body = cleaned.slice(bodyStart, i - 1).trim();
    tests.push({ name, body });
    headerRegex.lastIndex = i;
  }

  return { ok: true, tests };
}

/**
 * Builds the isolated, read-only response object exposed to test scripts.
 * Never includes auth credentials, cookies, tokens, or app state.
 */
export function buildSafeTestResponse(apiResponse) {
  const headersObj = {};
  if (Array.isArray(apiResponse?.headers)) {
    for (const h of apiResponse.headers) {
      if (h?.key) {
        headersObj[String(h.key).toLowerCase()] = h.value;
      }
    }
  } else if (apiResponse?.headers && typeof apiResponse.headers === "object") {
    for (const [k, v] of Object.entries(apiResponse.headers)) {
      headersObj[k.toLowerCase()] = v;
    }
  }

  let data = apiResponse?.rawText ?? "";
  if (apiResponse?.isJson && apiResponse?.prettyJson) {
    try {
      data = JSON.parse(apiResponse.prettyJson);
    } catch {
      data = apiResponse.rawText;
    }
  } else if (apiResponse?.data !== undefined) {
    data = apiResponse.data;
  }

  return {
    status: apiResponse?.status ?? 0,
    statusText: apiResponse?.statusText ?? "",
    data,
    headers: headersObj,
    time: apiResponse?.duration ?? apiResponse?.time ?? 0,
  };
}

/**
 * Executes a declarative test script against an API response snapshot.
 */
export function runApiTests(script, apiResponse, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const start = performance.now();
  const trimmed = String(script || "").trim();

  if (!trimmed) {
    return {
      ok: true,
      total: 0,
      passed: 0,
      failed: 0,
      durationMs: 0,
      results: [],
    };
  }

  if (trimmed.length > MAX_SCRIPT_LENGTH) {
    return {
      ok: false,
      error: `Test script exceeds maximum allowed size (${MAX_SCRIPT_LENGTH} characters).`,
      total: 0,
      passed: 0,
      failed: 0,
      durationMs: Math.round(performance.now() - start),
      results: [],
    };
  }

  const parsed = parseTestBlocks(trimmed);
  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
      total: 0,
      passed: 0,
      failed: 0,
      durationMs: Math.round(performance.now() - start),
      results: [],
    };
  }

  if (parsed.tests.length === 0) {
    return {
      ok: false,
      error:
        'No valid test() blocks found. Example: test("Status is 200", () => { expect(response.status).toBe(200); });',
      total: 0,
      passed: 0,
      failed: 0,
      durationMs: Math.round(performance.now() - start),
      results: [],
    };
  }

  const safeResponse = buildSafeTestResponse(apiResponse);
  const results = [];
  let passedCount = 0;
  let failedCount = 0;

  for (const block of parsed.tests) {
    if (performance.now() - start > timeoutMs) {
      return {
        ok: false,
        error: `Test execution timed out after ${timeoutMs}ms.`,
        total: results.length,
        passed: passedCount,
        failed: failedCount,
        durationMs: Math.round(performance.now() - start),
        results,
      };
    }

    const assertionCheck = parseAssertions(block.body);
    if (!assertionCheck.ok) {
      failedCount++;
      results.push({
        name: block.name,
        passed: false,
        error: assertionCheck.error,
      });
      continue;
    }

    if (assertionCheck.assertions.length === 0) {
      failedCount++;
      results.push({
        name: block.name,
        passed: false,
        error: "Test block contains no expect(response.*).matcher(...) assertions.",
      });
      continue;
    }

    let testError = null;
    for (const a of assertionCheck.assertions) {
      const resolved = resolveResponsePath(a.expr, safeResponse);
      if (!resolved.ok) {
        testError = resolved.error;
        break;
      }
      const outcome = evaluateMatcher(resolved.value, a.matcher, a.expected);
      if (!outcome.pass) {
        testError = outcome.message;
        break;
      }
    }

    if (testError) {
      failedCount++;
      results.push({ name: block.name, passed: false, error: testError });
    } else {
      passedCount++;
      results.push({ name: block.name, passed: true, error: null });
    }
  }

  return {
    ok: true,
    total: results.length,
    passed: passedCount,
    failed: failedCount,
    durationMs: Math.max(0, Math.round(performance.now() - start)),
    results,
  };
}
