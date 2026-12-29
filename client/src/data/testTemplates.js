/**
 * Prebuilt APIHub test script templates.
 * Executed safely via the zero-eval declarative test runner.
 */
export const TEST_TEMPLATES = [
  {
    id: "status-code",
    label: "Status Code",
    description: "Check that the response status is 200 OK.",
    code: `test("Status code is 200", () => {\n  expect(response.status).toBe(200);\n});\n\ntest("Status text is truthy", () => {\n  expect(response.statusText).toBeTruthy();\n});`,
  },
  {
    id: "response-structure",
    label: "Response Structure",
    description: "Verify expected JSON properties exist on the response body.",
    code: `test("Response contains id property", () => {\n  expect(response.data).toHaveProperty("id");\n});\n\ntest("Response contains title property", () => {\n  expect(response.data).toHaveProperty("title");\n});`,
  },
  {
    id: "response-time",
    label: "Response Time",
    description: "Ensure response latency stays under a threshold.",
    code: `test("Response time is under 1000ms", () => {\n  expect(response.time).toBeLessThan(1000);\n});`,
  },
  {
    id: "array-validation",
    label: "Array Validation",
    description: "Check that an array response has items and expected structure.",
    code: `test("Response array is not empty", () => {\n  expect(response.data.length).toBeGreaterThan(0);\n});\n\ntest("First item has an id", () => {\n  expect(response.data[0]).toHaveProperty("id");\n});`,
  },
  {
    id: "header-validation",
    label: "Header Validation",
    description: "Confirm Content-Type header indicates JSON.",
    code: `test("Content-Type header exists", () => {\n  expect(response.headers).toHaveProperty("content-type");\n});\n\ntest("Content-Type is JSON", () => {\n  expect(response.headers["content-type"]).toContain("application/json");\n});`,
  },
];
