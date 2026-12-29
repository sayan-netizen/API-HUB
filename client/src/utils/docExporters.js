/**
 * API Documentation generator and exporters (Markdown, JSON, OpenAPI 3.1.0).
 *
 * Honesty rule:
 * - Never invents fake response examples or guessed schemas.
 * - Clearly marks OpenAPI schema fields requiring manual completion.
 * - Strips sensitive header values when mapping saved requests.
 */

const SENSITIVE_HEADERS = new Set([
  "authorization",
  "proxy-authorization",
  "cookie",
  "x-api-key",
  "api-key",
]);

function extractPathFromUrl(rawUrl, baseUrl = "") {
  const url = String(rawUrl || "").trim();
  if (!url) return "/";
  if (baseUrl && url.startsWith(baseUrl)) {
    const rest = url.slice(baseUrl.length).split("?")[0];
    return rest.startsWith("/") ? rest : `/${rest}`;
  }
  try {
    return new URL(url).pathname || "/";
  } catch {
    const clean = url.split("?")[0];
    return clean.startsWith("/") ? clean : `/${clean}`;
  }
}

function slugify(str) {
  return String(str || "section")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Generates an API documentation project draft from saved requests.
 * Does NOT invent response examples.
 */
export function generateDocFromRequests({
  title = "API Documentation",
  description = "",
  version = "1.0.0",
  baseUrl = "",
  authInstructions = "",
  sourceType = "collection",
  collectionId = null,
  requests = [],
}) {
  const endpoints = (requests || []).map((req, idx) => ({
    id: `ep-${req._id || idx + 1}-${idx}`,
    group: req.group || "General",
    name: req.name || `${req.method || "GET"} Endpoint`,
    method: String(req.method || "GET").toUpperCase(),
    url: req.url || "",
    description: "",
    params: (req.params || [])
      .filter((p) => p?.key)
      .map((p) => ({
        key: p.key,
        value: p.value ?? "",
        description: "",
        required: false,
      })),
    headers: (req.headers || [])
      .filter((h) => h?.key && !SENSITIVE_HEADERS.has(h.key.toLowerCase()))
      .map((h) => ({
        key: h.key,
        value: h.value ?? "",
        description: "",
        required: false,
      })),
    authType: req.auth?.type || "none",
    requestBodyExample: req.body || "",
    responseExample: "", // Intentionally left blank unless captured or supplied manually
    statusCodes: [{ code: 200, description: "Response status (update as needed)" }],
  }));

  return {
    title,
    version,
    description,
    baseUrl,
    authInstructions,
    sourceType,
    collectionId,
    endpoints,
  };
}

/**
 * Exports a documentation project to clean, readable Markdown.
 */
export function exportToMarkdown(doc) {
  const lines = [];
  lines.push(`# ${doc.title || "API Documentation"}`);
  lines.push("");
  if (doc.version) lines.push(`**Version:** \`${doc.version}\``);
  if (doc.baseUrl) lines.push(`**Base URL:** \`${doc.baseUrl}\``);
  lines.push("");

  if (doc.description) {
    lines.push(doc.description);
    lines.push("");
  }

  if (doc.authInstructions) {
    lines.push("## Authentication");
    lines.push("");
    lines.push(doc.authInstructions);
    lines.push("");
  }

  const endpoints = doc.endpoints || [];
  if (endpoints.length > 0) {
    lines.push("## Table of Contents");
    lines.push("");
    for (const ep of endpoints) {
      lines.push(`- [${ep.method} ${ep.name}](#${slugify(`${ep.method}-${ep.name}`)})`);
    }
    lines.push("");
  }

  const groups = endpoints.reduce((acc, ep) => {
    const g = ep.group || "General";
    if (!acc[g]) acc[g] = [];
    acc[g].push(ep);
    return acc;
  }, {});

  for (const [groupName, groupEndpoints] of Object.entries(groups)) {
    lines.push(`## ${groupName}`);
    lines.push("");

    for (const ep of groupEndpoints) {
      lines.push(`### ${ep.method} ${ep.name}`);
      lines.push("");
      lines.push(`\`${ep.method} ${ep.url || "/"}\``);
      lines.push("");

      if (ep.description) {
        lines.push(ep.description);
        lines.push("");
      }

      if (ep.authType && ep.authType !== "none") {
        lines.push(`**Authentication:** \`${ep.authType.toUpperCase()}\``);
        lines.push("");
      }

      if (ep.params?.length > 0) {
        lines.push("#### Query Parameters");
        lines.push("");
        lines.push("| Name | Example | Required | Description |");
        lines.push("| --- | --- | --- | --- |");
        for (const p of ep.params) {
          lines.push(
            `| \`${p.key}\` | \`${p.value}\` | ${p.required ? "Yes" : "No"} | ${p.description || "—"} |`
          );
        }
        lines.push("");
      }

      if (ep.headers?.length > 0) {
        lines.push("#### Headers");
        lines.push("");
        lines.push("| Header | Value | Description |");
        lines.push("| --- | --- | --- |");
        for (const h of ep.headers) {
          lines.push(`| \`${h.key}\` | \`${h.value}\` | ${h.description || "—"} |`);
        }
        lines.push("");
      }

      if (ep.requestBodyExample) {
        lines.push("#### Request Body Example");
        lines.push("");
        lines.push("```json");
        lines.push(ep.requestBodyExample);
        lines.push("```");
        lines.push("");
      }

      if (ep.responseExample) {
        lines.push("#### Response Example");
        lines.push("");
        lines.push("```json");
        lines.push(ep.responseExample);
        lines.push("```");
        lines.push("");
      }

      if (ep.statusCodes?.length > 0) {
        lines.push("#### Status Codes");
        lines.push("");
        lines.push("| Code | Description |");
        lines.push("| --- | --- |");
        for (const s of ep.statusCodes) {
          lines.push(`| \`${s.code}\` | ${s.description || "—"} |`);
        }
        lines.push("");
      }
    }
  }

  return lines.join("\n").trim() + "\n";
}

/**
 * Exports a clean JSON representation excluding internal IDs and tokens.
 */
export function exportToJson(doc) {
  const clean = {
    title: doc.title,
    version: doc.version,
    description: doc.description,
    baseUrl: doc.baseUrl,
    authInstructions: doc.authInstructions,
    endpoints: (doc.endpoints || []).map((ep) => ({
      group: ep.group,
      name: ep.name,
      method: ep.method,
      url: ep.url,
      description: ep.description,
      authType: ep.authType,
      params: ep.params,
      headers: ep.headers,
      requestBodyExample: ep.requestBodyExample,
      responseExample: ep.responseExample,
      statusCodes: ep.statusCodes,
    })),
  };
  return JSON.stringify(clean, null, 2);
}

/**
 * Exports an OpenAPI 3.1.0 specification object.
 * Clearly marks schema sections needing manual completion instead of inventing schemas.
 */
export function exportToOpenApi(doc) {
  const paths = {};
  const securitySchemes = {};

  for (const ep of doc.endpoints || []) {
    const pathKey = extractPathFromUrl(ep.url, doc.baseUrl);
    const methodKey = String(ep.method || "GET").toLowerCase();

    if (!paths[pathKey]) paths[pathKey] = {};

    const parameters = [
      ...(ep.params || []).map((p) => ({
        name: p.key,
        in: "query",
        required: Boolean(p.required),
        description: p.description || "TODO: Document query parameter",
        schema: { type: "string" },
        ...(p.value ? { example: p.value } : {}),
      })),
      ...(ep.headers || []).map((h) => ({
        name: h.key,
        in: "header",
        required: Boolean(h.required),
        description: h.description || "TODO: Document header",
        schema: { type: "string" },
        ...(h.value ? { example: h.value } : {}),
      })),
    ];

    const operation = {
      summary: ep.name,
      description: ep.description || "TODO: Add endpoint description",
      tags: [ep.group || "General"],
      ...(parameters.length > 0 ? { parameters } : {}),
      responses: {},
    };

    if (ep.authType === "bearer") {
      securitySchemes.BearerAuth = { type: "http", scheme: "bearer" };
      operation.security = [{ BearerAuth: [] }];
    } else if (ep.authType === "basic") {
      securitySchemes.BasicAuth = { type: "http", scheme: "basic" };
      operation.security = [{ BasicAuth: [] }];
    } else if (ep.authType === "apikey") {
      securitySchemes.ApiKeyAuth = {
        type: "apiKey",
        in: "header",
        name: "X-API-Key",
      };
      operation.security = [{ ApiKeyAuth: [] }];
    }

    if (["post", "put", "patch"].includes(methodKey)) {
      let exampleObj = undefined;
      if (ep.requestBodyExample) {
        try {
          exampleObj = JSON.parse(ep.requestBodyExample);
        } catch {
          exampleObj = ep.requestBodyExample;
        }
      }
      operation.requestBody = {
        description: "TODO: Complete request body schema",
        content: {
          "application/json": {
            schema: {
              type: "object",
              description: "TODO: Define exact request properties",
            },
            ...(exampleObj !== undefined ? { example: exampleObj } : {}),
          },
        },
      };
    }

    const statuses =
      ep.statusCodes && ep.statusCodes.length > 0
        ? ep.statusCodes
        : [{ code: 200, description: "TODO: Document response" }];

    for (const s of statuses) {
      const entry = {
        description: s.description || "TODO: Document status response",
      };
      if (Number(s.code) >= 200 && Number(s.code) < 300 && ep.responseExample) {
        let parsedResp = ep.responseExample;
        try {
          parsedResp = JSON.parse(ep.responseExample);
        } catch {
          // Leave as raw string
        }
        entry.content = {
          "application/json": {
            schema: {
              type: "object",
              description: "TODO: Complete response schema manually",
            },
            example: parsedResp,
          },
        };
      }
      operation.responses[String(s.code)] = entry;
    }

    paths[pathKey][methodKey] = operation;
  }

  return {
    openapi: "3.1.0",
    info: {
      title: doc.title || "API Documentation",
      version: doc.version || "1.0.0",
      description: doc.description || "TODO: Add API description",
    },
    ...(doc.baseUrl ? { servers: [{ url: doc.baseUrl }] } : {}),
    paths,
    ...(Object.keys(securitySchemes).length > 0
      ? { components: { securitySchemes } }
      : {}),
  };
}
