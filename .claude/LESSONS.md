# Lessons from past Claude Code sessions

A running record of mistakes made while working in this repo, written so a
future session doesn't repeat them. Each entry says what was done, what it
cost, and the rule that follows. Vague advice ("be careful") is useless here —
keep entries concrete.

---

## Graduated to portable skills

Patterns first learned here have been written up as standalone agent skills in
[aleexwong/claude-skills](https://github.com/aleexwong/claude-skills), so a
different project can start with them. The entries below stay where they are:
the skill carries the general rule, this file keeps the local cost that earned
it. When something here graduates, add a row rather than deleting the entry.

| Learned from | Skill (plugin) |
|---|---|
| `src/lib/mapbox/` and `vite-project/docs/mapbox.md` — budget, IndexedDB cache, RouteSketch fallback | `metered-vendor-api` (browser-boundaries) |
| `firestore.rules`, `SECURITY_REVIEW.md`, `isValidRedirect`, the client-side upload caps | `client-trust-boundary` (browser-boundaries) |
| `features/plan` draft persistence, the sign-in handoff, `useSavePlan` | `guest-first-persistence` (browser-boundaries) |
| `src/lib/seo/`, `features/seo-pages/`, `PRD_COMPETITOR_COMPARISON_SEO.md` | `programmatic-seo` |
| CLAUDE.md **Typography** and the three font fixes behind it | `silent-webfonts` |
| The Verification sections in this file, and `.claude/skills/verify-in-browser` | `verify-before-claiming` (working-practices) |
| This file, CLAUDE.md, `.claude/agents/`, `.claude/settings.json` | `project-memory` (working-practices) |
| `src/lib/llm/page-docs.ts`, `scripts/verifyAgentRouting.ts` | `source-of-truth` (working-practices) |
| `middleware.ts`, `llms.txt`, the `/mcp` page, `AI_AGENT_DISCOVERY.md` | `agent-legible` |

---

## Session: `/conditions` heat & altitude calculator (PR #80)

### Verification

**Trusted a smoke test that was silently lying.**
The test matched substrings against `document.body.innerText`, but several
headings use Tailwind's `uppercase` class. `innerText` applies CSS
`text-transform`, so `"Realistic"` never matched `"REALISTIC HALF MARATHON
FINISH"`. Every assertion reported MISS while the page was rendering
perfectly. This nearly got misread as "the feature is broken."
→ **Rule:** when a DOM assertion fails, confirm the failure is real before
acting on it. Match case-insensitively, or assert against `textContent`
(which ignores `text-transform`) rather than `innerText`.

**Reached for `pkill -f "vite preview"` and killed the shell running it.**
The pattern matched the wrapper process too. Exit code 144, twice, plus a
spurious background-task failure notification.
→ **Rule:** don't `pkill -f` on a pattern that matches your own command line.
Use the background task ID, or `pkill -f` a pattern anchored to the binary.

**Put the first math-verification script in the scratchpad** with import paths
like `../../../../home/user/trainpace/vite-project/src/...`, then had to `sed`
it into the project anyway so the `@/` alias and `node_modules` would resolve.
→ **Rule:** scripts that import project code belong in the project (e.g.
`vite-project/scripts/_scratch.ts`, run with `vite-node`, deleted afterward).
Only put provider-agnostic scratch work in the scratchpad dir.

**Re-derived a browser-launch recipe that was already written down.** Burned two
failed runs rediscovering the `executablePath` workaround for the pinned-version
mismatch — which `.claude/skills/verify-in-browser/SKILL.md` already documents,
along with two more traps this session never hit (the forced-loopback proxy
setting, and routing Google Fonts through `curl`). The half-remembered version
recorded here was also *worse*: a version-pinned
`/opt/pw-browsers/chromium-1194/chrome-linux/chrome` that breaks on the next
browser bump, where the skill uses the stable `/opt/pw-browsers/chromium`.
→ **Rule:** check `.claude/skills/` before solving an environment or workflow
problem from scratch. For anything browser-driven, start from
`verify-in-browser` — do not reinvent the launch recipe.
→ **Note:** that skill postdated this branch's base commit, so it was absent
from the working tree. Worth a `git log origin/main -- .claude/` when a branch
has been open a while.

### Code quality

**Wrote a nonsense artifact into a file and shipped it to disk:**
`{Math.round(points.length > 0 ? 0 : 0) === 0 && "your"}` inside JSX copy — a
half-finished thought that would have rendered a stray conditional word. Caught
on self-review a moment later, but it should never have been written.
→ **Rule:** when drafting long files in one pass, don't leave placeholder
expressions in. If a value isn't resolved yet, write the literal text.

**Added `// eslint-disable-next-line react-hooks/exhaustive-deps` as a first
move**, when the actual fix — moving a helper function inside the `useMemo`
that used it — was two lines and strictly better.
→ **Rule:** a lint suppression is a last resort, never an opening move. Fix the
dependency, don't silence the rule.

**Exported a plain helper (`formatDewPoint`) from a component file**, tripping
`react-refresh/only-export-components`. The feature convention in CLAUDE.md
already calls for a per-feature `utils.ts`.
→ **Rule:** component files export components. Helpers go in the feature's
`utils.ts` from the start.

**Edited `features/vdot-calculator/index.ts` to add exports, then reverted it
entirely.** The barrel re-exports the `VdotCalculator` component, so importing
from it in a new lazy-loaded route risks pulling the whole component tree into
that chunk. The right call — deep-import the pure `vdot-math` module — was
knowable before touching the file.
→ **Rule:** think through the chunking implication before editing a barrel. For
pure-math or pure-util modules, deep-import; reserve barrel imports for
components. Don't touch unrelated files speculatively.

### Design & layout

**Designed left-aligned UI without checking global styles.** The Vite template's
`#root { text-align: center }` in `App.css` is still present and centers
everything by default. Only caught it from a screenshot, after the whole
feature was built.
→ **Rule:** grep `App.css` / `index.css` for global resets before writing page
layout. See the Gotchas entry in CLAUDE.md.

**Built two nested flex columns, which stacked wrong on mobile** — the
training-paces table landed between the input and the answer, burying the
headline result. Also only caught from a screenshot.
→ **Rule:** when choosing between nested columns and an ordered grid, reason
about the single-column stack order first. Nested columns concatenate
(`col1-all`, then `col2-all`); explicit `order-*` utilities control it.

### Process

**Opened with "I'll pick up where I left off"** before verifying there was any
prior work. The branch was at exact parity with `main` — there was nothing to
continue. Corrected later, but the first claim was asserted, not checked.
→ **Rule:** verify the premise of a continuation request before restating it as
fact. `git log`/`git diff` against the base branch takes one call.

### What worked, and is worth repeating

- **Verifying the math against known external values**, not just that it
  compiled — Magnus dew points (30°C/50% → 18.4°C) and published altitude
  VO₂max figures. A throwaway `vite-node` harness printing scenarios caught
  nothing broken but made the numbers defensible in review.
- **Driving the real page in a browser at two breakpoints.** Both layout bugs
  above were invisible to `tsc`, ESLint, and the production build.
- **Checking lint warning counts before and after** to prove the new code added
  zero, rather than eyeballing a 96-line warning list.

---

## Session: Mapbox course maps + request budget (branch `claude/mapbox-integration-rate-limit`)

### Verification

**Blanked the app with a Playwright route pattern and spent three runs
reading the wreckage as a component bug.** Aborting analytics traffic with
`/posthog/` also matches the app's own
`/node_modules/.vite/deps/posthog-js.js`, so React never mounted. Every probe
dutifully reported `img=no sketch=no note=-` across fifteen pages — a
completely consistent, completely false picture of the feature.
→ **Rule:** anchor Playwright abort/route patterns to the host
(`/^https:\/\/([a-z-]+\.)*posthog\.com\//`), never a bare product name. A
dependency's filename contains the vendor's name too.
→ **Corollary:** "nothing rendered anywhere" is a harness failure until
proven otherwise. Print `#root.innerHTML.length` and the `h1` before
concluding anything about the component under test.

**`waitUntil: "networkidle"` never fires on any page that touches Firestore.**
With no reachable backend the SDK retries for ~10s and then keeps a channel
open, so `goto` times out at 30s. Use `domcontentloaded` plus an explicit
`waitForSelector` on the thing being measured.

**Wrote `.env` to the repo root instead of `vite-project/`** because the Bash
tool resets cwd between calls ("Shell cwd was reset to /home/user/trainpace").
Vite silently served an env with one variable in it, Firebase threw
`auth/invalid-api-key`, and the page rendered empty — which looked exactly
like the previous failure.
→ **Rule:** absolute paths for file writes in this repo; the shell cwd does not
persist. Confirm env changes landed with
`curl -s localhost:5173/src/lib/firebase.ts | head -1` rather than assuming.

### Code quality

**Projected Web Mercator with mixed units and it looked plausible.** Longitude
in *degrees* on x against Mercator latitude in *radians* on y — a factor of
57 — flattened every course into a horizontal line. Boston is genuinely a
near-straight east–west line, so the first screenshot looked *correct*. Only
NYC, which runs south-to-north through five boroughs, exposed it.
→ **Rule:** when checking a projection, pick the input whose expected shape is
least ambiguous. A route that "looks about right" proves nothing if its true
shape is close to the failure mode's.

**Overlaid a caption on a full-bleed SVG with `absolute inset-x-0 bottom-0`**
and it landed on the start marker. A sibling row in a flex column costs the
same and cannot collide.

### Process

**Nearly shipped a doc that git would have discarded.** `vite-project/.gitignore`
ignores `*.md`, so `docs/mapbox.md` needed `git add -f`. The already-referenced
`docs/agent-traffic.md` is *not* in the repo for exactly this reason.
→ **Rule:** after writing docs under `vite-project/`, check `git status` shows
them. `git check-ignore -v <path>` explains why when it doesn't.

### What worked, and is worth repeating

- **Checking the polyline encoder against Google's published reference vector**
  (`_p~iF~ps|U_ulLnnqC_mqNvxq`@`) rather than eyeballing a map. Instant,
  unambiguous pass/fail on the one piece of pure math in the change.
- **Pre-seeding `localStorage` with 12 timestamps to test the rate limiter**
  instead of trying to trigger it by hammering. Deterministic, and it also
  proved the recovery path by aging the stamps out.
- **Stubbing `window.mapboxgl` via `addInitScript`** to verify the interactive
  path — which options the map is constructed with, how many budget slots it
  spends — without a real token. Also caught that a failed GL load correctly
  charges nothing.

### Caught in review, not by me

Nine real findings on the Mapbox branch after it was already pushed. The three
worth internalising:

**Put a ref on one render branch and the other branch silently disables the
effect.** `MapboxRoutePreview` swapped its map container for the fallback
sketch when the budget cap hit, so `mapContainer.current` was null on every
later effect run — a map that hit the cap once stayed a sketch for the rest of
the session, with no retry affordance. It read as correct because the *first*
render always worked.
→ **Rule:** if an effect guards on `ref.current`, the ref'd element must be
unconditionally mounted. Overlay the fallback; do not substitute it.

**Treated a recoverable event as fatal and leaked the thing that caused it.**
`map.on("error", …)` fires for a single 404 tile. Marking the whole map failed
was wrong, and not calling `.remove()` left a live WebGL context on a hidden
node still fetching billable tiles — the exact cost the branch existed to stop.
→ **Rule:** before handling a library's error event, find out what routinely
fires it. And any teardown path for a resource that holds a socket, a context,
or a request loop must actually dispose of it.

**Asserted an invariant in docs without grepping for violations.** Wrote "all
Mapbox access goes through `src/lib/mapbox/`" into CLAUDE.md while
`utils/geocoding.ts` was still calling `api.mapbox.com` directly, on every
poster open.
→ **Rule:** an invariant added to CLAUDE.md is a claim about the whole
repo. `grep` for counter-examples before writing it down, and either fix them
or scope the claim.

Also: two static images per race-page view, because the page renders bundled
points and then swaps in the Firestore track — a changed fingerprint misses the
cache. Cost-saving work needs its cost *measured on the real render sequence*,
not on the first paint.

**Wrote a fallback's guarantee into the docs without running the fallback.**
Claimed the request budget "still applies" when localStorage is unavailable,
falling back to an in-memory log that was "per-tab". It is per *page load* —
module state dies with the page — so across 15 navigations the cap did not
hold at all. The claim survived review and only fell over when the degraded
mode was actually exercised in a browser.
→ **Rule:** a fallback path is untested code until you have run it. Simulate
the failure (`Storage.prototype.setItem` throwing, `indexedDB` undefined) rather
than reasoning about it — and never state a guarantee for a path you have not
executed.

---

## Session: agent reachability / SEO + GEO pass

**Imported `node:fs` into `prerender.jsx`.** The prerender script is bundled
with the browser build (Vite externalizes Node builtins to an empty stub), so
`existsSync` was "not exported by __vite-browser-external" and the build died.
→ **Rule:** `prerender.jsx` and everything it imports must be browser-safe. Do
file-system work in the post-build scripts (`scripts/generateMarkdown.ts`).

**Created a source file ending in `.md` and it silently never reached git.**
`vite-project/.gitignore` ignores `*.md` (for the generated mirrors). The
`llms.txt` intro template would have been missing in CI and on Vercel.
→ **Rule:** after adding files, check `git status` lists them as untracked. A
new file that is not listed is ignored — use `git check-ignore -v <path>`.

**Trusted that every SPA route had real static HTML.** The catch-all rewrite to
`/index.html` meant `/about`, `/faq`, junk URLs, and even missing `.md` mirrors
returned 200 with the *home page's* HTML and canonical. Nothing failed; it only
showed up by fetching the live site with curl.
→ **Rule:** verify SEO/agent changes against the built `dist/` and the live
site, not the code. `npm run verify-seo` now fails the build on the known cases.

## A Firestore query the rules deny broke "Delete Account"

`deleteUserData` cleaned up five collections with `where("userId", "==", uid)`.
One of them, `user_training_goals`, has a rule keyed on the doc id, so
Firestore denied that query, `Promise.all` rejected, and `deleteUser` never
ran. Every user who tried to delete their account got a generic error. The
build, lint and E2E all passed; it was found only by deleting a test account
on the live site.
→ **Rule:** a query's permissions are not checked until it runs. Every query
in `src/` is now run against the real rules in the emulator
(`npm run test:rules`, in CI), and a guard fails if a new query is not in
that test.

---

## Session: UX/UI audit fixes (Dec 2026)

**Mapbox's own CSS silently overrode Tailwind on the map mount.**
`MapboxRoutePreview` put `absolute inset-0` on the GL container. `mapbox-gl.css`
is injected at runtime (after Tailwind) and sets `.mapboxgl-map { position:
relative }` at the same specificity, so the mount collapsed to 0 px and the
Boston sample showed a blank map for months. The poster map worked only
because it used inline styles.
→ **Rule:** position a Mapbox GL container with inline `style`, never utility
classes, and give it a `ResizeObserver` → `map.resize()`: GL only tracks
window resizes, not its card settling after mount.

---

## Session: Lighthouse performance (Dec 2026)

**E2E ran against another worktree's code.** `playwright.config.ts` sets
`reuseExistingServer: true` on port 5173, and a parallel session's dev server
already held it. 65 tests "passed" against the wrong branch; two failures
showed a nav menu this branch doesn't have.
→ **Rule:** before `npm run test:e2e`, run `lsof -nP -iTCP:5173 -sTCP:LISTEN`.
If another checkout owns the port, leave it running and use a temporary config
on a different port with `reuseExistingServer: false`.

---

## Session: cleanup and race pages with parallel subagents (PRs #168–#172, Dec 2026)

### Working with subagents

**Passed on a subagent's finding as fact, and it was partly wrong.** The report
said the live race page showed no tips. It did, and the user agreed to a plan
that listed work already done.
→ **Rule:** before telling the user about a subagent's finding, open the file it
names and confirm it. Say "not checked" about anything you did not open.

**Merged into a subagent's worktree while it was still testing.** Its commit was
there, so the work looked finished. The branch changed under its test run.
→ **Rule:** a commit does not mean the agent is done. Wait for its final report
before touching its branch or worktree.

**Gave two agents the same file at the same time.** Splitting
`RaceSeoLanding.tsx` by region did not prevent a conflict: both changed the
imports and the lines around the data loading.
→ **Rule:** one file, one agent. If two tasks need the same file, run them one
after the other and base the second branch on the first.

**Chose branch bases before deciding the PRs.** The SEO branch started from the
cleanup branch, then had to be moved to `main` to be its own PR, with conflicts.
→ **Rule:** list the PRs and their merge order first. Base a branch on `main`
unless it needs another PR's code.

### Verification

**Committed a broken merge.** A conflict was resolved by keeping one side of each
hunk, which dropped the `faqItems` line. `tsc` reported eight errors, but the
commands were joined with `;`, so the commit ran anyway.
→ **Rule:** join checks and commits with `&&`. After resolving a conflict, check
that the lines each side added are still there.

**Ran E2E without reading the `e2e-test` skill.** 70 tests failed on a missing
browser, which that skill explains. A build was also running at the same time,
so the spec that reads `dist/` found no file.
→ **Rule:** read `.claude/skills/e2e-test` before the first E2E run. Finish
`npm run build` before starting E2E.
→ **Also:** a temporary Playwright config cannot live in `node_modules` (Node
refuses to load TypeScript there). Put it in `vite-project/` and delete it after.
Use a new port for each worktree; a subagent's dev server can outlive the agent.

### Code quality

**Restyled the login pages without testing the redirect check they rely on.**
`isValidRedirect` accepted `/\evil.com`, which a browser opens as another site.
The bug was older, but the rewrite and its tests passed over it.
→ **Rule:** when changing an auth screen, test its security helpers with hostile
input. Check URLs with `new URL(path, base).origin`, not with `startsWith`.

**Deleted functions that planning docs still told people to run.** The search
covered code only.
→ **Rule:** search the root `*.md` files and `.claude/` for a name before
deleting it.

### What worked, and is worth repeating

- **Writing the failing test first** for the stale race data. It failed without
  the fix, which proved both the bug and the test.
- **Comparing `dist/` before and after** deleting 3,800 lines of SEO code. All
  546 text files were byte-identical.
- **Testing all branches merged together** before opening the PRs. That is where
  the conflict and the dropped line appeared.
- **Comparing all 111 race pages with their prerendered content** in one unit
  test, instead of checking three pages by hand.
- **Reviewing with agents that had not written the code.** They found the
  redirect bug.
