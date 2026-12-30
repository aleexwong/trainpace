// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { raceSeoPages } from "@/features/seo-pages/seoPages";
import { getPageDoc } from "@/lib/llm/page-docs";
import RaceSeoLanding from "../RaceSeoLanding";

vi.mock("@/lib/firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: () => ({}),
  getDoc: async () => ({ exists: () => false, data: () => undefined }),
}));
vi.mock("@/components/utils/StaticRouteMap", () => ({ default: () => null }));

/** The page after load, as text. Block edges count as spaces. */
async function renderPage(slug: string) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={[`/race/${slug}`]}>
          <Routes>
            <Route path="/race/:raceSlug" element={<RaceSeoLanding />} />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>
    )
  );
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(container.querySelector("[aria-busy]")).toBeNull();
  });
  const headings = [...container.querySelectorAll("h2")].map((h) => h.textContent);
  const text = container.textContent ?? "";
  await act(async () => root.unmount());
  return { headings, text };
}

it("shows the prerendered sections, in the same order, on every race page", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const problems: string[] = [];

  for (const { slug, path } of raceSeoPages) {
    const { headings, text } = await renderPage(slug);
    const blocks = getPageDoc(path).blocks;
    // The live page links to the other tools with cards instead.
    const end = blocks.findIndex((b) => b.type === "heading" && b.text === "Other TrainPace tools");
    const content = blocks.slice(0, end);

    // The facts block is titled with the race name alone on the live page.
    const expected = content
      .flatMap((b) => (b.type === "heading" && b.level === 2 ? [b.text] : []))
      .map((t) => t.replace(/ course (facts|guide)$/, ""));
    if (JSON.stringify(headings) !== JSON.stringify(expected)) {
      problems.push(`${slug}: ${headings.join(" | ")} != ${expected.join(" | ")}`);
    }

    const questions = content.flatMap((b) => (b.type === "heading" && b.level === 3 ? [b.text] : []));
    const lists = content.flatMap((b) => (b.type === "list" ? b.items : []));
    const advice = content.flatMap((b) =>
      b.type === "table" && b.headers.includes("Advice") ? b.rows.map((r) => r[1] + r[2]) : []
    );
    for (const item of [...questions, ...lists, ...advice]) {
      if (item !== "Course highlights" && !text.includes(item)) problems.push(`${slug}: missing "${item}"`);
    }
  }
  expect(problems).toEqual([]);
}, 60_000);
