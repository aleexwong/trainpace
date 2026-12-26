// Prints a Markdown table of test results for the GitHub Actions run summary.
// Reads the JSON reports CI writes to reports/. A missing report means that
// suite did not run, usually because an earlier step failed.
import { existsSync, readFileSync } from "node:fs";

const read = (name) => {
  const file = `reports/${name}.json`;
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null; // cut off mid-write, e.g. the step was killed
  }
};

function vitest(report) {
  const failed = report.testResults.flatMap((file) => {
    const tests = file.assertionResults.filter((t) => t.status === "failed").map((t) => t.fullName);
    // A file that fails to load has no test results of its own.
    return tests.length || file.status !== "failed" ? tests : [`${file.name.split("/").pop()} (did not load)`];
  });
  return {
    passed: report.numPassedTests,
    failed,
    flaky: [],
    skipped: report.numPendingTests + report.numTodoTests,
  };
}

function playwright(report) {
  const specs = (suite) => [...(suite.specs ?? []), ...(suite.suites ?? []).flatMap(specs)];
  const all = report.suites.flatMap(specs);
  const named = (status) =>
    all.filter((s) => s.tests.some((t) => t.status === status)).map((s) => `${s.file}:${s.line} ${s.title}`);
  return {
    passed: report.stats.expected,
    failed: [...named("unexpected"), ...report.errors.map((e) => e.message?.split("\n")[0] ?? "Unknown error")],
    flaky: named("flaky"),
    skipped: report.stats.skipped,
  };
}

const suites = [
  ["Unit", "unit", vitest],
  ["Firestore rules", "rules", vitest],
  ["E2E", "e2e", playwright],
].map(([label, name, parse]) => {
  const report = read(name);
  const result = report && parse(report);
  // Vitest exits 1 on an error outside any test (a missing package, a late
  // throw) but still writes success: true, so trust the step's outcome.
  if (result && !result.failed.length && process.env[`${name.toUpperCase()}_OUTCOME`] === "failure") {
    result.failed.push("error outside a test, see the job log");
  }
  return [label, result];
});

console.log("## Test results\n");
console.log("| Suite | Result | Passed | Failed | Flaky | Skipped |");
console.log("|---|---|--:|--:|--:|--:|");
for (const [label, r] of suites) {
  console.log(
    r
      ? `| ${label} | ${r.failed.length ? "❌ Failed" : "✅ Passed"} | ${r.passed} | ${r.failed.length} | ${r.flaky.length} | ${r.skipped} |`
      : `| ${label} | ⚪ Did not finish | – | – | – | – |`
  );
}
for (const key of ["failed", "flaky"]) {
  const names = suites.flatMap(([label, r]) => (r?.[key] ?? []).map((n) => `- ${label}: \`${n.replaceAll("`", "'")}\``));
  if (names.length) console.log(`\n### ${key === "failed" ? "Failed" : "Flaky (passed on retry)"}\n\n${names.join("\n")}`);
}
