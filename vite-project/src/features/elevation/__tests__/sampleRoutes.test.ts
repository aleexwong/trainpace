import { describe, expect, it } from "vitest";
import marathonData from "@/data/marathon-data.json";
import { SAMPLE_ROUTE } from "../sampleRoutes";

describe("SAMPLE_ROUTE", () => {
  it("points at the Boston route the race page uses", () => {
    const boston = (marathonData as Record<string, { slug?: string }>).boston;
    expect(SAMPLE_ROUTE.path).toBe(`/elevation-finder/${boston.slug}`);
  });
});
