---
name: e2e-test
description: Write, run and debug TrainPace Playwright E2E tests in the repo's page-object style (vite-project/e2e/*.spec.ts + e2e/pages/*Page.ts). Use when adding a test for a new page or feature, when a spec fails or flakes, when asked to "add E2E coverage", or before claiming a UI flow works. Covers the page-object pattern, the sandbox config that makes `playwright test` run here, and the harness traps that made earlier sessions report confident false results (innerText vs textContent, networkidle on Firestore pages, un-anchored route patterns, a blank app read as a component bug).
---

# TrainPace E2E tests

Specs live in `vite-project/e2e/`, page objects in `vite-project/e2e/pages/`. CI (`.github/workflows/e2e.yml`) runs `npm run build` and then `npx playwright test` on every PR to `main`, against the dev server on `localhost:5173` with placeholder Firebase env (see `playwright.config.ts`).

For a one-off screenshot or a measurement (fonts, layout), use the `verify-in-browser` skill instead. This skill is for tests that stay in the repo.

## The house style

**One page object per page**, in `e2e/pages/<Name>Page.ts`:

```ts
import { type Page, type Locator } from "@playwright/test";

export class ConditionsPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly calculateButton: Locator;
  readonly result: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1 });
    this.calculateButton = page.getByTestId("conditions-calculate");
    this.result = page.getByTestId("conditions-result");
  }

  async goto() {
    await this.page.goto("/conditions", { waitUntil: "domcontentloaded" });
    await this.heading.waitFor();
  }

  async calculateAndWaitForResults() {
    await this.calculateButton.click();
    await this.result.waitFor({ state: "visible", timeout: 10000 });
  }
}
```

- Locators are built once, in the constructor, as `readonly` fields. A locator that takes an argument is a method (`raceTypeButton(type)`).
- Actions are `async` methods named for what the user does (`selectPreset`, `fillTime`). A method that waits says so: `calculateAndWaitForResults`.
- Choose locators in this order: `getByRole` with a name, then `getByLabel`, then `getByTestId`. If nothing fits, add a `data-testid="<feature>-<thing>"` to the component (`fuel-calculate`, `fuel-race-half`). Never use CSS classes: Tailwind classes change all the time.
- Some pages render a desktop and a mobile copy of a control. Use `.locator("visible=true").first()`, as `FuelPlannerPage` does.
- Nav goes through `NavigationHelper` (`goToCalculator()` and so on). Add a method there; do not write nav clicks in specs.

**Specs** — `e2e/<feature>.spec.ts`, a `test.describe("<Feature>")` block, test names that start with `should …`:

```ts
import { test, expect } from "@playwright/test";
import { ConditionsPage } from "./pages/ConditionsPage";

test.describe("Conditions calculator", () => {
  test("should show an adjusted finish time for a hot race", async ({ page }) => {
    const conditions = new ConditionsPage(page);
    await conditions.goto();
    // ...fill every required field, including ones with defaults that might change
    await conditions.calculateAndWaitForResults();
    await expect(conditions.result).toContainText("3:52");
  });
});
```

- Assert with web-first `expect(locator)` matchers (`toBeVisible`, `toHaveText`, `toContainText`, `toHaveValue`). They retry, so no `waitForTimeout`.
- Assert a **real value** where the feature computes one (a pace, a split, a gel count). "Results card is visible" passes even when the maths is wrong. Get the expected value from a known source, not from a run of the app.
- Fill **every required field**. `633542f` fixed a flaky plan test that had left the race date empty.
- SEO and prerender checks (`seo-guides.spec.ts`) read `<title>`, meta, canonical and JSON-LD. CI builds first, so they can also read `dist/`. Keep titles at 60 chars or less and descriptions under 160.

## Running it in this sandbox

The project pins a newer Playwright than the browser that is installed here. Plain `npx playwright test` fails with "Executable doesn't exist … npx playwright install". **Do not run `playwright install`.** Instead, use a config in the scratchpad that reuses the real one and changes only the browser path. Do not commit it: CI must keep using the normal config.

```bash
S=<your scratchpad dir>
ln -sfn /home/user/trainpace/vite-project/node_modules "$S/node_modules"
cat > "$S/pw.sandbox.config.ts" <<'EOF'
import { defineConfig } from "@playwright/test";
import base from "/home/user/trainpace/vite-project/playwright.config";

const app = "/home/user/trainpace/vite-project";
export default defineConfig({
  ...base,
  testDir: `${app}/e2e`,
  reporter: "line",
  use: { ...base.use, launchOptions: { executablePath: "/opt/pw-browsers/chromium" } },
  webServer: { ...(base.webServer as object), cwd: app },
});
EOF
```

```bash
cd /home/user/trainpace/vite-project && npx playwright test -c "$S/pw.sandbox.config.ts" e2e/fuel-planner.spec.ts --trace off
```

- `--trace off` always, unless you are debugging one failing test (`--trace on` for that test only).
- The `node_modules` symlink is what lets the scratchpad config import `@playwright/test`.
- If pages load as proxy error pages, add `PLAYWRIGHT_DISABLE_FORCED_CHROMIUM_PROXIED_LOOPBACK=1` before the command. It was not needed for `playwright test` with this config at the time of writing, but raw scripts need it (see `verify-in-browser`).
- Vitest unit tests are separate: `npx vitest run src`. Without `src`, Vitest also picks up these Playwright files and fails.

## Harness traps

Each of these produced a confident, wrong answer in an earlier session (see `.claude/LESSONS.md`).

### 1. `innerText` follows CSS, `textContent` does not

Several headings use Tailwind's `uppercase`. `innerText` applies `text-transform`, so it returns `"REALISTIC HALF MARATHON FINISH"`, and a check for `"Realistic"` fails while the page is fine. This was tested here on Playwright 1.58:

| Call | Reads | Sees uppercase? |
|---|---|---|
| `expect(l).toHaveText()` / `toContainText()` | `textContent` | no, safe |
| `page.getByText()` | `textContent` | no, safe |
| `await l.innerText()` | `innerText` | **yes** |
| `toHaveText(x, { useInnerText: true })` | `innerText` | **yes** |

Use the matchers. Use `innerText()` only when you need rendered line breaks (as `training-plan.spec.ts` does with `.split("\n")[0]`), and then compare case-insensitively.

### 2. `networkidle` never fires on a page that opens Firestore

There is no reachable Firebase backend in tests. The SDK retries for about 10 s and then keeps a channel open, so `goto` or `waitForLoadState("networkidle")` hangs until the 30 s timeout. Pages that read Firestore for a guest:

- `/race` and `/race/:slug` (`RaceIndex`, `RaceSeoLanding`)
- `/preview-route/:slug` (`PreviewRoute`)
- `/elevation-finder/:docId`, `/dashboard`, `/settings`, `/admin/*`

For these, and for **all new tests**, use `goto(url, { waitUntil: "domcontentloaded" })` and then wait for the element you are about to check. The older page objects (`CalculatorPage`, `FuelPlannerPage`, `LoginPage`, …) use `networkidle` on guest pages that do not open Firestore, and they pass. Leave them alone, but do not copy the pattern.

### 3. Anchor route patterns to the host

```ts
// Wrong: also matches /node_modules/.vite/deps/posthog-js.js. React never mounts.
await page.route(/posthog/, (r) => r.abort());

// Right
await page.route(/^https:\/\/([a-z-]+\.)*posthog\.com\//, (r) => r.abort());
```

A dependency's file name contains the vendor's name too. This applies to every route or abort pattern: PostHog, Google Analytics, Mapbox, Firebase.

### 4. "Nothing rendered anywhere" means the harness is broken, until you prove otherwise

If every check fails the same way on every page, look at the setup before the component. Print these first:

```ts
console.log(await page.evaluate(() => ({
  root: document.getElementById("root")?.innerHTML.length ?? -1,
  h1: document.querySelector("h1")?.textContent ?? null,
  url: location.href,
})));
```

`root` near 0 means the app did not mount. Usual causes: a route pattern that blocked app code (trap 3), a missing or misplaced `.env` (Firebase throws `auth/invalid-api-key`), or a proxy error page instead of the app. Fix the harness, then look at the feature.

### 5. Other things that cost time before

- **Do not `pkill -f "vite"`.** The pattern matches your own shell, and you kill the command that is running the test. Stop a background server by its task ID.
- **Use absolute paths for `.env` and other files.** The shell's working directory resets between commands. `.env` belongs in `vite-project/`, not the repo root.
- **Set up state directly.** To test a limit, pre-seed `localStorage` (for example 12 timestamps for the Mapbox budget) instead of clicking until it trips. For a saved plan, seed `trainpace_plan_draft`. To test a third-party script without a key, stub it with `page.addInitScript` (for example `window.mapboxgl`).

## Before you say a test works

1. **See it fail once.** Change the expected value (or break the feature), run it, and watch it go red. Then change it back. A test that cannot fail proves nothing.
2. **Run it several times:** `--repeat-each=3`. One green run of a new test is not enough.
3. Run the whole spec file, not just your test. A shared page object change can break others.
4. `npm run lint` covers `e2e/` too.
5. If it was hard to get right, add a short entry to `.claude/LESSONS.md` in the house format: what happened, what it cost, the rule.
