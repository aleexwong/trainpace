/**
 * Guards against global CSS that silently beats component styling.
 *
 * A rule whose selector has no class, id or attribute (e.g. `button`,
 * `a`, `h1`, `body`) hits every element of that type in the app. Outside
 * `@layer`, such a rule also lands after Tailwind's preflight, so any
 * element without its own utility class gets it. That is how the Vite
 * starter's `button { background-color: #1a1a1a }` made every unstyled
 * button black in OS dark mode.
 *
 * Rule enforced here: element-wide rules must live inside `@layer base`
 * (where Tailwind utilities always override them), and global CSS must not
 * switch on `prefers-color-scheme` — the app has no dark theme.
 *
 * Run: npm run verify-css (also part of `npm run lint`).
 */
import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import postcss, { type AtRule, type Rule } from "postcss";

const root = path.resolve(import.meta.dirname, "..");
const files = globSync("src/**/*.css", { cwd: root });

// `:root`, `html`, `*` and pseudo-elements are fine at top level only when
// they don't style a concrete element type; `:root` holds custom props/fonts.
const ALLOWED = new Set([":root", "*", "*::before", "*::after"]);

function isElementWide(selector: string): boolean {
  const s = selector.trim();
  if (ALLOWED.has(s)) return false;
  // Scoped by a class, id or attribute somewhere → not global.
  return !/[.#[]/.test(s);
}

function insideLayer(rule: Rule): boolean {
  for (let p = rule.parent; p; p = p.parent as typeof p) {
    if (p.type === "atrule" && (p as AtRule).name === "layer") return true;
    // Keyframe steps (`from`, `50%`) are not element selectors.
    if (p.type === "atrule" && /keyframes$/.test((p as AtRule).name)) return true;
  }
  return false;
}

const problems: string[] = [];

for (const file of files) {
  const css = postcss.parse(readFileSync(path.join(root, file), "utf8"), {
    from: file,
  });

  css.walkAtRules("media", (at) => {
    if (/prefers-color-scheme/.test(at.params)) {
      problems.push(
        `${file}:${at.source?.start?.line}  @media ${at.params} — the app has no dark theme; OS dark mode must not restyle anything`
      );
    }
  });

  css.walkRules((rule) => {
    if (insideLayer(rule)) return;
    const global = rule.selectors.filter(isElementWide);
    if (global.length) {
      problems.push(
        `${file}:${rule.source?.start?.line}  "${global.join(", ")}" styles every element of that type outside @layer — move it into @layer base or scope it with a class`
      );
    }
  });
}

if (problems.length) {
  console.error(`verify-css: ${problems.length} problem(s)\n`);
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}
console.log(`verify-css: ${files.length} CSS files OK`);
