import test from "node:test";
import assert from "node:assert/strict";
import { runApiTests } from "../testRunner.js";

const sampleResponse = {
  status: 200,
  statusText: "OK",
  duration: 145,
  isJson: true,
  prettyJson: JSON.stringify({
    id: 42,
    title: "APIHub Testing",
    tags: ["api", "testing"],
    meta: { active: true, deleted: false },
  }),
  headers: [{ key: "Content-Type", value: "application/json; charset=utf-8" }],
};

test("passes multiple valid assertions across matchers", () => {
  const script = `
    test("Status is 200", () => {
      expect(response.status).toBe(200);
    });
    test("Has id and title", () => {
      expect(response.data).toHaveProperty("id");
      expect(response.data.title).toContain("APIHub");
    });
    test("Tags equal expected array", () => {
      expect(response.data.tags).toEqual(["api", "testing"]);
    });
    test("Latency within threshold", () => {
      expect(response.time).toBeLessThan(1000);
      expect(response.time).toBeGreaterThan(10);
    });
    test("Booleans", () => {
      expect(response.data.meta.active).toBeTruthy();
      expect(response.data.meta.deleted).toBeFalsy();
    });
    test("Header validation", () => {
      expect(response.headers["content-type"]).toContain("application/json");
    });
  `;

  const report = runApiTests(script, sampleResponse);
  assert.equal(report.ok, true);
  assert.equal(report.total, 6);
  assert.equal(report.passed, 6);
  assert.equal(report.failed, 0);
});

test("reports failing assertions with clear error messages", () => {
  const script = `
    test("Expect 201", () => {
      expect(response.status).toBe(201);
    });
    test("Missing property", () => {
      expect(response.data).toHaveProperty("email");
    });
  `;

  const report = runApiTests(script, sampleResponse);
  assert.equal(report.ok, true);
  assert.equal(report.total, 2);
  assert.equal(report.passed, 0);
  assert.equal(report.failed, 2);
  assert.ok(report.results[0].error.includes("200"));
  assert.ok(report.results[1].error.includes("email"));
});

test("handles empty test script gracefully", () => {
  const report = runApiTests("   ", sampleResponse);
  assert.equal(report.ok, true);
  assert.equal(report.total, 0);
  assert.equal(report.results.length, 0);
});

test("reports invalid syntax without executing arbitrary JS", () => {
  const report = runApiTests("test('broken', () => { expect(response.status).toBe(200);", sampleResponse);
  assert.equal(report.ok, false);
  assert.ok(report.error.toLowerCase().includes("unclosed"));
});

test("blocks access to globals and prototype properties", () => {
  const globalScript = `
    test("Try reading window", () => {
      expect(window.localStorage).toBeTruthy();
    });
    test("Try prototype traversal", () => {
      expect(response.data.__proto__).toBeTruthy();
    });
  `;

  const report = runApiTests(globalScript, sampleResponse);
  assert.equal(report.ok, true);
  assert.equal(report.failed, 2);
  assert.ok(report.results[0].error.includes("response.*"));
  assert.ok(report.results[1].error.includes("blocked"));
});
