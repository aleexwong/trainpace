# CLAUDE.md

Guidance for Claude Code when working in the TrainPace codebase.

## Project Overview

TrainPace (https://trainpace.com) is a React/TypeScript web app for runners: training pace calculator, VDOT calculator, training plan builder, GPX elevation analysis, AI race-fuel planner, goals tracking, personal dashboard, race poster generator, and a blog. Deployed on Vercel with 80+ prerendered SEO pages.

## Commands

All commands run from `vite-project/`:

```bash
npm install               # Install dependencies
npm run dev               # Dev server at localhost:5173
npm run build             # tsc -b + production build + generated indexes + verify-seo
npm run lint              # ESLint
npm run test:e2e          # Playwright E2E tests
npm run test:e2e:ui       # Playwright UI mode
npm run generate-markdown # Write dist/: .md mirrors, llms.txt, llms-full.txt, llms-index.json, sitemap.xml, app-shell.html (part of `build`)
npm run verify-seo        # Check dist/: one title/description/canonical per page, www host, sitemap = indexable pages, llms.txt links resolve (part of `build`)
npm run verify-agent-routing  # Check Accept negotiation + .md path mapping
npm run verify-css        # Element-wide CSS rules must sit in @layer base; no prefers-color-scheme (part of `lint` and `build`)
npm run test:rules        # Every Firestore query in src, run against firestore.rules in the emulator (needs Java; runs in CI)
```

Verification is `npm run build` (which runs `verify-seo`) + `npm run lint` + Playwright E2E. There are also a few Vitest unit tests (plan schedule, GPX parsing, elevation, difficulty): run `npx vitest run src`. Pass the `src` path — without it Vitest also picks up the Playwright files in `e2e/` and fails on them. GPX tests use `@xmldom/xmldom` because Node has no `DOMParser`.

## Structure

```
trainpace/
├── vite-project/           # The app (all work happens here)
│   ├── src/
│   │   ├── features/       # 11 self-contained feature modules (see below)
│   │   ├── components/     # Shared UI: ui/ (shadcn), layout/, login/, faq/, elevationfinder/
│   │   ├── pages/          # Route-level components
│   │   ├── lib/            # firebase.ts, seo/ (PSEO system), llm/ (agent-facing content), utils.ts (cn), gpxMetaData.ts
│   │   ├── services/       # gemini.ts (AI nutrition)
│   │   ├── data/           # blog-posts.json, marathon-data.json, faq-data.json
│   │   └── hooks/ types/ utils/ config/
│   ├── e2e/                # Playwright specs + page object models (e2e/pages/)
│   ├── scripts/            # generateMarkdown.ts (+ llms-intro.txt), verifySeoOutput.ts, verifyAgentRouting.ts, testGemini.ts
│   ├── middleware.ts       # Vercel edge: Accept negotiation + agent request logging
│   ├── docs/agent-traffic.md   # How to read AI-agent traffic in server logs
│   └── vite.config.ts      # @ alias → ./src; prerender routes come from lib/llm/page-docs
├── .github/workflows/e2e.yml   # CI: Playwright on push to main + PRs
├── firebase.json / firestore.rules
└── vercel.json
```

**Features** (`src/features/`): `auth`, `pace-calculator`, `vdot-calculator`, `plan` (training plan builder, `plan-math.ts`), `goals`, `elevation`, `fuel`, `dashboard`, `blog`, `poster`, `pace-band`, `seo-pages` (PSEO configs).

Each feature is self-contained: `components/`, `hooks/`, `types.ts`, optional `utils.ts`, public API via `index.ts` barrel. Import as `@/features/[name]`.

## Tech Stack

React 18 + TypeScript 5.6, Vite 5 (prerender plugin), React Router 7, Tailwind CSS 3.4, shadcn/ui + Radix, Firebase 11 (Auth/Firestore/Storage), Chart.js, Mapbox (Static Images + GL JS), Zod + React Hook Form, Google Gemini API, PostHog + GA4, Playwright.

## Routes (src/App.tsx)

```
/calculator, /calculator/:seoSlug     Pace calculator + PSEO landings
/vdot                                 VDOT calculator
/plan, /plan/:seoSlug                 Training plan builder + PSEO landings
/pace-band                            Printable pace band (3D preview + PDF)
/fuel, /fuel/:seoSlug                 Fuel planner + PSEO landings
/race, /race/:raceSlug                Race index + race prep pages
/elevation-finder[/:docId], /elevation-finder/guides/:seoSlug   GPX analysis
/dashboard, /onboarding, /settings    AuthGuard-protected
/blog, /blog/:slug                    Blog
/preview-route/:slug                  Marathon route previews
/login /register /logout /reset-password   Auth
/faq /privacy /terms /about /ethos    Static
*                                     Landing (fallback)
```

## Conventions

- Components `PascalCase`, hooks `useCamelCase`, utilities `camelCase`, types/interfaces `PascalCase`.
- Business logic lives in custom hooks; components stay presentational.
- Forms: Zod schema + React Hook Form.
- Auth state via `useAuth()` from `src/features/auth/AuthContext.tsx`.
- Persistence: localStorage for guest/preferences, Firestore for signed-in users.
- shadcn/ui components in `src/components/ui/` are **copied source, not npm packages** — add new ones by pasting from the shadcn docs, never via CLI.
- `cn()` from `src/lib/utils.ts` for conditional classnames.

## Common Tasks

- **New page**: component in `src/pages/` → route in `src/App.tsx` → nav links in `src/components/layout/MainLayout.tsx` → if it needs static generation, add the path to `getAllDocPaths()` in `src/lib/llm/page-docs.ts` (`vite.config.ts` reads that list) and give it a case in `getContentBlocks()` so it prerenders real content instead of the generic fallback.
- **New feature**: folder in `src/features/[name]/` with barrel `index.ts`.
- **Protect a route**: wrap with `<AuthGuard>` in `App.tsx`.
- **New SEO page**: add config to `src/features/seo-pages/seoPages.ts` (give it an id from `generatePageId`; `__tests__/seoPageIds.test.ts` checks for duplicate ids and paths and for broken `relatedPageIds`). Routing, prerendering, the sitemap, and llms.txt all pick it up automatically.
- **Blog post**: append to `src/data/blog-posts.json`.
- **Prerendered page copy**: edit `src/lib/llm/page-docs.ts`, not `prerender.jsx`. One block model feeds the static HTML, the `.md` mirror, and `llms-full.txt`.
- **llms.txt**: the prose intro is `scripts/llms-intro.txt`; the link sections are generated (`src/lib/llm/indexes.ts`). There is no `public/llms.txt` or `public/sitemap.xml` — both are build output.
- **Alias routes** (same page, two URLs — `/elevationfinder`, `/ethos`): add to `ALIAS_ROUTES` in `page-docs.ts` so the canonical points at the primary path and the alias stays out of the sitemap.

## Environment

Required in `vite-project/.env` (see `.env.example`): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_MAPBOX_TOKEN`.

## Subagent Model Selection

When delegating work to subagents (Task tool or `.claude/agents/*.md` definitions), pick the model by task complexity — don't run everything on the most expensive model:

| Model | Alias | Full ID | Use for |
|-------|-------|---------|---------|
| Claude Opus | `opus` | `claude-opus-4-8` | Complex reasoning: architecture decisions, cross-feature refactors, debugging subtle state/async bugs, security review |
| Claude Sonnet | `sonnet` | `claude-sonnet-5` | Default workhorse: feature implementation, component work, test writing, code review |
| Claude Haiku | `haiku` | `claude-haiku-4-5` | Fast/cheap tasks: file search, codebase exploration, lint fixes, simple renames, summarizing files |

Example subagent definition (`.claude/agents/explorer.md`):

```yaml
---
name: explorer
description: Read-only codebase search and summarization
model: haiku
tools: Read, Grep, Glob
---
```

Guidelines:
- Use `haiku` for read-only exploration fanned out in parallel — it's the cheapest way to map unfamiliar code.
- Use `sonnet` for scoped, well-specified implementation subtasks.
- Reserve `opus` for tasks where a wrong answer is expensive (data model changes, Firestore rules, SEO system changes).
- Prefer the alias (`opus`/`sonnet`/`haiku`) in agent frontmatter so definitions track the latest model automatically.

## UI Guidelines

Rules for all UI work. Much of the existing UI predates them, so nearby code that breaks a rule is not a precedent.

**Text**
- Delete all text the user can act without. Don't over-explain, especially with sublabels.
- Use words customers understand, with one term per concept on every surface. Don't leak codebase details or tech jargon into the UI.
- Put helpful but secondary explanations in tooltips, not directly on the page as sublabels or walls of text.
- Show each fact once per page.
- HTML inputs only need 1 label. Don't add a sublabel except when displaying an error code.
- Write plain, literal copy. No slogans, cute headings, or "X, not Y" phrasing.
- Buttons name the exact action ("Create X", not "Submit").
- No eyebrow labels, zero-padded numbering ("01", "02"), or all caps.
- Never join words with separator characters (word · word, a | b). Use a layout that fits the content.

**Less UI**
- Be as minimal as reasonably possible. A page shouldn't feel busy or overwhelm the user with text or busy UI.
- Delete low-value data: unnecessary counts or timestamps, KPI tiles, and share bars, unless the user can act on them.
- Use the fewest borders possible, and never nest them.
- Never use a colored left border as an accent.
- Use a badge only for an exception the user must notice, never for the default case or plain metadata.
- Use color only for meaning.
- No glows, gradients, pulsing dots, or decorative icons.
- Never use a sparkles icon (`Sparkles` in lucide-react, `IconSparkles` in Tabler). Pick an icon that matches the meaning.
- Hide a section that doesn't apply. Show an empty state with a CTA only when the user can add the missing data.

**Layout**
- Use the proximity principle in all designs: related items sit close together, and larger gaps between groups give the page visual breaks.
- Put each control next to the thing it changes.
- Keep the main content above the fold on a 14-inch laptop, and check narrow widths.
- Give each view one dominant element.
- Use the shared page container. Inside it, use the available width before wrapping or truncating, and don't add extra max widths to text.
- Align items exactly, and give sibling controls the same size.
- No layout shift: reserve space for loading, hover, and selected states, and never change font weight on selection.

**Behavior**
- Make the full row clickable, with a cue that is visible before hover.
- Show a summary first, and cap long lists with "Show more".
- Use one skeleton that matches the final layout. Never chain skeletons or flash an empty state while loading.
- Use one filled primary button per view.
- Never nest modals. Find or propose a different mechanism.
- Keep tabs and filters in the URL so views are shareable and survive a refresh.

**Consistency**
- Reuse the existing component, and apply each change to all sibling pages.
- Keep pages simple but not bland, with one strong visual anchor.
- Show logos instead of words whenever possible for brands, dependencies, and integrations.
- Use monospace only for literal machine text (code, commands, IDs) and the existing button and badge themes. Dropdown and menu options use the body font. For columns of numbers, use Space Grotesk with `tabular-nums` (see Typography).
- Draw charts with straight lines and square marks. Always show isolated points.

**Paper/Figma/Subframe and process**
- For a large redesign, draw about 3 structurally different options in the design tool, then wait for a choice before coding.
- Study Mobbin or an alternative to find inspiration and best practices.
- Critique your own screen, then delete more, before showing it.
- When removing UI, clean up any obsolete plumbing and zombie code wherever necessary.

## Typography

Two webfonts, loaded from Google Fonts in `vite-project/index.html`: **DM Sans** (body, Tailwind `font-sans`) and **Space Grotesk** (headings, Tailwind `font-display`, plus an `h1`–`h6` rule in `index.css`'s `@layer base`).

`:root` in `index.css` sets `font-synthesis: none`. That is deliberate — it avoids ugly faux-bold and faux-oblique — but it means **any face missing from the font URL fails silently rather than being faked**. Adding a weight or style to markup is not enough; it has to be in the request too. Known consequences:

- **Space Grotesk stops at 700.** Google Fonts returns HTTP 400 for a request at 800. `font-extrabold` or `font-black` on a heading silently renders as 700 — pick `font-bold` instead, or switch the element to a family that goes heavier.
- **Italics need the `1,...` axis** on DM Sans (`ital,opsz,wght@0,...;1,...`). Drop it and every `italic` element renders upright, with no error anywhere.
- **Space Grotesk has a `tnum` table; DM Sans does not.** So `font-variant-numeric: tabular-nums` works on Space Grotesk and is a no-op on DM Sans. Any column of numbers, and anything that animates through digits, must use Space Grotesk or it will jitter.
- **Always give a webfont a fallback stack.** A bare `font-family: "Space Grotesk"` falls back to the browser default *serif* when the font fails to load, which looks nothing like the design. In `feature-shots.css` use the `--display` / `--mono` custom properties rather than naming families inline.

Verify font changes by measuring rendered metrics in a browser, not by reading the CSS — see the `verify-in-browser` skill. `document.fonts.check()` in particular does **not** answer "is this face available".

## Gotchas

- `console.*` calls are stripped in production builds (esbuild config in `vite.config.ts`).
- **A Firestore list query the rules deny fails as a whole, at run time.** Nothing in the build catches it, and with `console.*` stripped, production shows only a generic error. When you add or change a query, add it to `QUERIES` in `vite-project/firestore-tests/rules.test.ts` (the "covers every query in src" test fails until you do) and run `npm run test:rules`. When you change `firestore.rules`, run it too. A rule keyed on the doc id (`user_training_goals`) denies any `where("userId", ...)` query: read those docs by id.
- **Code that loads on every page** (`main.tsx`, `MainLayout`, `AuthContext`, anything they import) gets `auth` from `@/lib/firebaseApp`, never `@/lib/firebase` — the latter pulls Firestore + Storage (~85 KB gzip) into the entry bundle. Route components can use either.
- Maps fall back to a tile-free SVG course outline (`RouteSketch`) without a valid `VITE_MAPBOX_TOKEN`.
- **All Mapbox access goes through `src/lib/mapbox/`** — one CDN loader, one rolling request budget, one IndexedDB image cache. Never call `api.mapbox.com` or construct a `mapboxgl.Map` outside it, or that usage is unmetered. Default to `StaticRouteMap` (one cheap, cached API request); use `MapboxRoutePreview` only when the map must pan/zoom or track a marker, since each mount is a billable map load. A call site that replaces its points after mount (bundled thumbnail → Firestore track) must pass `awaitingPoints`, or it buys two images per view. See `vite-project/docs/mapbox.md`.
- **The pace band has one layout in millimetres** (`buildBand` in `features/pace-band/band-math.ts`). The 3D view, the flat fallback and the PDF only draw it, so change sizes and text there, not in a renderer. Three.js loads only through the lazy `WristView`; never import `wrist-scene.ts` from code that is not lazy. The arm is a real body mesh (MakeHuman, CC0) in `features/pace-band/assets/`. Change its pose, shape or skin in `scripts/build-arm-model.py` and run it again; do not model body parts in code.
- There is no service worker. `public/site.webmanifest` makes the site installable, but nothing is cached offline. Keep the FAQ's "Does TrainPace work offline?" answer in `src/data/faq-data.json` in line with that.
- Firebase Auth supports **two** sign-in paths: Google OAuth (`signInWithPopup`
  in `features/auth/LoginButton.tsx`) and email/password (`/register`,
  `/reset-password`). An earlier version of this file claimed Google-only; that
  was wrong. The email/password minimum is **12 characters**, enforced by the
  Zod schema in `components/login/Register.tsx` — keep that number and the
  `auth/weak-password` message in sync if you change it.
- Legacy `/elevationfinder` routes must keep working (redirect aliases in `App.tsx`).
- Keep SEO titles at 60 chars or less and descriptions under 160; `verify-seo` reports pages over the limit (warnings, not failures). Static-page, blog and preview-route titles live in `src/lib/seo/titles.ts` and are read by **both** `page-docs.ts` (prerendered HTML) and the page's `<Helmet>`, so they can't drift apart. Never type a `<title>` string directly in a component. Generated titles go through `fitTitle()`; a blog headline over 60 chars gets a `seoTitle` in `blog-posts.json`.
- **One host: `https://trainpace.com` (no www).** Canonicals, `og:url`, JSON-LD, sitemap and llms files all use it, and `vercel.json` 308s `www.trainpace.com` to it. ESLint fails on any `https://www.trainpace.com` string in source, and `verify-seo` fails the build if a `www.trainpace.com` URL appears in dist. Use `BASE_URL` from `src/lib/seo/types.ts`.
- **Non-prerendered routes get `app-shell.html`** (noindex, no canonical) via the `vercel.json` rewrite, not the home page. Paths with a file extension are not rewritten, so a missing `.md`/image is a real 404. Anything that should be indexed must be in `getAllDocPaths()`.
- **The home page's header and hero are real static HTML** (`renderHome` in `prerender.jsx`), so they paint before the JS runs. `SiteHeader` and `LandingHero` are rendered in Node: no browser APIs at render time and no Firebase imports. Keep the wrapper classes in `renderHome` in step with `MainLayout` and `Landing`, or the page shifts on boot. `Landing` must stay a non-lazy import in `App.tsx`.
- Prerendered head tags carry `data-rh="true"` so React Helmet replaces them on boot instead of duplicating them. A page that omits its own Helmet canonical/description therefore loses the static one once JS runs — give every routed page a Helmet canonical.
- **Global CSS on bare elements (`button`, `a`, `h1`, `body`…) must go inside `@layer base`**, and nothing may switch on `prefers-color-scheme` (the app has no dark theme). Leftover Vite starter CSS once made every unstyled `<button>` black for users in OS dark mode. `verify-css` fails `lint` and `build` on either.
- `src/App.css` still carries the Vite template's `#root { text-align: center }`. It cascades into every page, so left-aligned layouts need an explicit `text-left` on their container.
- shadcn `Slider` wraps Radix: the *thumb* is what receives focus and carries `role="slider"`. An `aria-label` on the root leaves it announced as unnamed — pass `thumbLabel` instead.

## Merging and Shipping

When you merge to `main` (which deploys to production), verify the result yourself before reporting back. Do not hand verification to Alex.

1. Before merging: all PR checks pass (e2e, Vercel preview) and the PR is mergeable.
2. After merging: wait for the Vercel production deployment to reach `success` for the merge commit.
3. Check production itself, not the build output: fetch the changed URLs on `https://trainpace.com` and confirm status 200, the expected `<title>`, canonical, `dateModified`, no `noindex`, and the changed content in the **raw prerendered HTML** (what crawlers see), not only the JS-rendered page.
4. For visual changes, look at the live page in a browser (see `verify-in-browser`).
5. Do any follow-up the change needs (for example Search Console "Request indexing" for changed SEO pages), then report what you verified and what you found.

## Past Mistakes

`.claude/LESSONS.md` records concrete mistakes from previous sessions (false-negative
DOM assertions, barrel-import chunking, mobile stack order, lint suppressions used as
first resort). Worth a skim before non-trivial work; append to it when a new one bites.
