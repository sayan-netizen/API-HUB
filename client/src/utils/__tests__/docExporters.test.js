import test from "node:test";
import assert from "node:assert/strict";
import {
  exportToJson,
  exportToMarkdown,
  exportToOpenApi,
  generateDocFromRequests,
} from "../docExporters.js";

const sampleRequests = [
  {
    _id: "r1",
    name: "List Users",
    method: "GET",
    url: "https://api.example.com/v1/users",
    params: [{ key: "limit", value: "25" }],
    headers: [
      { key: "Accept", value: "application/json" },
      { key: "Authorization", value: "Bearer SHOULD_BE_STRIPPED" },
    ],
    auth: { type: "bearer" },
    body: "",
  },
  {
    _id: "r2",
    name: "Create User",
    method: "POST",
    url: "https://api.example.com/v1/users",
    params: [],
    headers: [{ key: "Content-Type", value: "application/json" }],
    auth: { type: "bearer" },
    body: '{"name":"Ada"}',
  },
];

test("generates doc without inventing response examples and strips sensitive headers", () => {
  const doc = generateDocFromRequests({
    title: "Users API",
    baseUrl: "https://api.example.com",
    requests: sampleRequests,
  });

  assert.equal(doc.endpoints.length, 2);
  assert.equal(doc.endpoints[0].responseExample, "");
  assert.equal(doc.endpoints[0].headers.length, 1);
  assert.equal(doc.endpoints[0].headers[0].key, "Accept");
});

test("exports readable Markdown with TOC, tables, and JSON body", () => {
  const doc = generateDocFromRequests({
    title: "Users API",
    version: "2.0.0",
    baseUrl: "https://api.example.com",
    requests: sampleRequests,
  });
  const md = exportToMarkdown(doc);

  assert.ok(md.includes("# Users API"));
  assert.ok(md.includes("## Table of Contents"));
  assert.ok(md.includes("### GET List Users"));
  assert.ok(md.includes('{"name":"Ada"}'));
});

test("exports clean JSON without internal IDs or secrets", () => {
  const doc = generateDocFromRequests({
    title: "Users API",
    requests: sampleRequests,
  });
  const parsed = JSON.parse(exportToJson(doc));
  assert.equal(parsed.title, "Users API");
  assert.equal(parsed.endpoints[0].id, undefined);
});

test("exports OpenAPI 3.1.0 with paths, securitySchemes, and TODO markers", () => {
  const doc = generateDocFromRequests({
    title: "Users API",
    version: "1.2.0",
    baseUrl: "https://api.example.com",
    requests: sampleRequests,
  });
  const spec = exportToOpenApi(doc);

  assert.equal(spec.openapi, "3.1.0");
  assert.equal(spec.info.title, "Users API");
  assert.ok(spec.paths["/v1/users"].get);
  assert.ok(spec.paths["/v1/users"].post.requestBody);
  assert.ok(spec.components.securitySchemes.BearerAuth);
  assert.ok(spec.paths["/v1/users"].post.description.includes("TODO"));
});
