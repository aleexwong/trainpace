import { describe, expect, it } from "vitest";
import { generatePageId } from "@/lib/seo";
import {
  calculatorSeoPages,
  elevationGuideSeoPages,
  fuelSeoPages,
  planSeoPages,
  raceSeoPages,
} from "../seoPages";

// The slug and id lookups keep only the last duplicate, and getRelatedLinks
// drops unknown ids, so these mistakes ship without any error. verify-seo reads
// the built pages and cannot see them either.
const pages = [
  ...calculatorSeoPages,
  ...fuelSeoPages,
  ...elevationGuideSeoPages,
  ...raceSeoPages,
  ...planSeoPages,
];

const duplicates = (values: string[]) => values.filter((v, i) => values.indexOf(v) !== i);

describe("SEO page configs", () => {
  it("have unique ids and paths", () => {
    expect(duplicates(pages.map((p) => p.id))).toEqual([]);
    expect(duplicates(pages.map((p) => p.path))).toEqual([]);
  });

  it("have an id and path that match the slug", () => {
    const mismatched = pages.filter(
      (p) => p.id !== generatePageId(p.tool, p.slug) || !p.path.endsWith(`/${p.slug}`)
    );
    expect(mismatched.map((p) => p.id)).toEqual([]);
  });

  it("only relate to pages that exist", () => {
    const ids = new Set(pages.map((p) => p.id));
    const broken = pages.flatMap((p) =>
      (p.relatedPageIds ?? []).filter((id) => !ids.has(id)).map((id) => `${p.id} -> ${id}`)
    );
    expect(broken).toEqual([]);
  });
});
