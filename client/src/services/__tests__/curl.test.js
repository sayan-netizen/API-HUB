import test from "node:test";
import assert from "node:assert/strict";
import { parseCurlCommand } from "../curlParser.js";
import { generateCurlCommand } from "../curlGenerator.js";

test("parses simple GET request with query parameters", () => {
  const res = parseCurlCommand(
    'curl "https://api.example.com/users?status=active&limit=10"'
  );
  assert.equal(res.ok, true);
  assert.equal(res.request.method, "GET");
  assert.equal(res.request.url, "https://api.example.com/users");
  assert.equal(res.request.params.length, 2);
  assert.equal(res.request.params[0].key, "status");
  assert.equal(res.request.params[0].value, "active");
});

test("parses multiline POST JSON request with custom & Bearer headers", () => {
  const cmd = `curl -X POST "https://api.example.com/posts" \\
    -H "Content-Type: application/json" \\
    -H "X-Custom: hello" \\
    -H "Authorization: Bearer my_secret_token" \\
    -d '{"title":"APIHub","count":2}'`;

  const res = parseCurlCommand(cmd);
  assert.equal(res.ok, true);
  assert.equal(res.request.method, "POST");
  assert.equal(res.request.auth.type, "bearer");
  assert.equal(res.request.auth.bearerToken, "my_secret_token");
  assert.equal(res.request.headers.length, 2);
  assert.equal(res.request.body, '{"title":"APIHub","count":2}');
  assert.ok(res.warnings.some((w) => w.toLowerCase().includes("credentials")));
});

test("parses Basic authentication via -u", () => {
  const res = parseCurlCommand(
    'curl -u alice:s3cr3t "https://api.example.com/private"'
  );
  assert.equal(res.ok, true);
  assert.equal(res.request.auth.type, "basic");
  assert.equal(res.request.auth.basicUsername, "alice");
  assert.equal(res.request.auth.basicPassword, "s3cr3t");
});

test("handles -G/--get converting -d into query params", () => {
  const res = parseCurlCommand(
    'curl -G "https://api.example.com/search" -d "q=test" -d "page=2"'
  );
  assert.equal(res.ok, true);
  assert.equal(res.request.method, "GET");
  assert.equal(res.request.body, "");
  assert.equal(res.request.params.length, 2);
  assert.equal(res.request.params[0].key, "q");
  assert.equal(res.request.params[0].value, "test");
});

test("warns on -k/--insecure without silently ignoring", () => {
  const res = parseCurlCommand('curl -k "https://self-signed.local/api"');
  assert.equal(res.ok, true);
  assert.ok(res.warnings.some((w) => w.includes("-k/--insecure")));
});

test("rejects unsupported cURL options instead of silently discarding them", () => {
  const res = parseCurlCommand(
    'curl --unknown-flag "https://api.example.com"'
  );
  assert.equal(res.ok, false);
  assert.deepEqual(res.unsupportedOptions, ["--unknown-flag"]);
});

test("generates cURL masking secrets by default and preserves {{variables}}", () => {
  const { command, hasSecrets } = generateCurlCommand(
    {
      method: "POST",
      url: "{{baseUrl}}/users",
      headers: [{ key: "X-Trace", value: "abc'def", enabled: true }],
      body: '{"name":"John"}',
      auth: { type: "bearer", bearerToken: "SUPER_SECRET" },
    },
    { mode: "preserve", includeSecrets: false }
  );

  assert.equal(hasSecrets, true);
  assert.ok(command.includes("{{baseUrl}}/users"));
  assert.ok(command.includes("YOUR_TOKEN"));
  assert.ok(!command.includes("SUPER_SECRET"));
  assert.ok(command.includes("abc'\\''def"));

  // Re-import round-trip check
  const reimported = parseCurlCommand(command);
  assert.equal(reimported.ok, true);
  assert.equal(reimported.request.method, "POST");
  assert.equal(reimported.request.url, "{{baseUrl}}/users");
  assert.equal(reimported.request.headers[0].value, "abc'def");
});

test("resolves environment variables when mode=resolve while masking secret vars", () => {
  const { command } = generateCurlCommand(
    {
      method: "GET",
      url: "{{baseUrl}}/{{apiVersion}}/items",
      headers: [{ key: "Authorization", value: "Bearer {{token}}", enabled: true }],
    },
    {
      mode: "resolve",
      environment: {
        variables: [
          { key: "baseUrl", value: "https://api.example.com", enabled: true, isSecret: false },
          { key: "apiVersion", value: "v2", enabled: true, isSecret: false },
          { key: "token", value: "", enabled: true, isSecret: true },
        ],
      },
      secretValues: { token: "REAL_SECRET" },
      includeSecrets: false,
    }
  );

  assert.ok(command.includes("https://api.example.com/v2/items"));
  assert.ok(!command.includes("REAL_SECRET"));
  assert.ok(command.includes("<REDACTED>"));
});
