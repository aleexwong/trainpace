import { describe, expect, it } from "vitest";
import { calculatorSeoPages } from "../seoPages";
import { goalPaceTables } from "../goalPaceTables";

const page = (slug: string) => calculatorSeoPages.find((p) => p.slug === slug)!;

describe("goalPaceTables", () => {
  it("centers the 2:30 half chart on known paces", () => {
    const [chart, splits] = goalPaceTables(page("sub-2-30-half-marathon-pace"));
    expect(chart.rows[4]).toEqual(["2:30:00", "7:07", "11:27"]);
    expect(chart.rows[0][0]).toBe("2:10:00");
    expect(chart.rows[8][0]).toBe("2:50:00");
    expect(splits.rows[splits.rows.length - 1]).toEqual(["Finish", "2:30:00"]);
  });

  it("covers every goal-time page and nothing else", () => {
    for (const p of calculatorSeoPages) {
      expect(goalPaceTables(p).length, p.slug).toBe(p.slug.startsWith("sub-") ? 2 : 0);
    }
  });
});
