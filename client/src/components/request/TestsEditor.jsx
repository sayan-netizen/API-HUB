import { FlaskConical, Play, ShieldCheck, Trash2 } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import { TEST_TEMPLATES } from "../../data/testTemplates";

function TestsEditor({ tests, onChange, onRunTests, canRunTests = false }) {
  const appendTemplate = (code) => {
    const trimmed = (tests || "").trim();
    onChange(trimmed ? `${trimmed}\n\n${code}` : code);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            <FlaskConical className="h-3.5 w-3.5 text-terracotta" />
            Automated Assertions
          </span>
          <Badge tone="neutral">
            <ShieldCheck className="h-3 w-3" />
            Zero-Eval Sandbox
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {tests.trim() && (
            <Button variant="ghost" size="sm" onClick={() => onChange("")}>
              <Trash2 className="h-3 w-3" />
              Clear
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            pill
            onClick={onRunTests}
            disabled={!canRunTests || !tests.trim()}
            title={
              canRunTests
                ? "Re-run tests against the current response without sending another HTTP request"
                : "Send a request first to generate a response to test"
            }
          >
            <Play className="h-3 w-3" />
            Run Tests
          </Button>
        </div>
      </div>

      {/* Template chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted mr-1">
          Templates:
        </span>
        {TEST_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            title={tpl.description}
            onClick={() => appendTemplate(tpl.code)}
            className="px-2.5 py-1 bg-paper border border-line rounded-full font-mono text-[10px] uppercase tracking-wider text-ink hover:border-terracotta hover:bg-terracotta-soft/40 transition-colors cursor-pointer"
          >
            + {tpl.label}
          </button>
        ))}
      </div>

      {/* Script Editor */}
      <textarea
        value={tests}
        onChange={(e) => onChange(e.target.value)}
        rows={8}
        spellCheck={false}
        placeholder={`test("Status code is 200", () => {\n  expect(response.status).toBe(200);\n});\n\ntest("Response contains id", () => {\n  expect(response.data).toHaveProperty("id");\n});\n\ntest("Response time is acceptable", () => {\n  expect(response.time).toBeLessThan(1000);\n});`}
        aria-label="Automated test script editor"
        className="w-full p-4 bg-paper border border-line rounded-[4px] font-mono text-xs sm:text-sm text-ink leading-relaxed focus:outline-none focus:bg-surface focus:border-ink/45 resize-y"
      />

      <p className="font-mono text-[10px] text-muted leading-relaxed">
        Available: <code>response.status</code>, <code>response.statusText</code>,{" "}
        <code>response.data</code>, <code>response.headers</code>,{" "}
        <code>response.time</code>. Matchers: <code>toBe</code>,{" "}
        <code>toEqual</code>, <code>toContain</code>, <code>toHaveProperty</code>,{" "}
        <code>toBeGreaterThan</code>, <code>toBeLessThan</code>,{" "}
        <code>toBeTruthy</code>, <code>toBeFalsy</code>.
      </p>
    </div>
  );
}

export default TestsEditor;
