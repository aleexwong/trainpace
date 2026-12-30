import { test, expect } from "@playwright/test";
import marathonData from "../src/data/marathon-data.json" with { type: "json" };
import barcelona from "../src/data/race-guides/barcelona-marathon.json" with { type: "json" };
import { RacePrepPage } from "./pages/RacePrepPage";

const { boston } = marathonData;

const races = [
  {
    kind: "course data",
    slug: "boston-marathon",
    faq: boston.faq,
    pacing: {
      summary: boston.paceStrategy.summary,
      rows: boston.paceStrategy.segments.map((s) => `Miles ${s.miles}${s.terrain}${s.advice}`),
    },
    fueling: boston.fuelingNotes,
    tips: boston.tips,
  },
  {
    kind: "a researched guide",
    slug: "barcelona-marathon",
    faq: barcelona.faq,
    pacing: {
      summary: barcelona.paceStrategy.summary,
      rows: barcelona.paceStrategy.segments.map((s) => `${s.section}${s.terrain}${s.advice}`),
    },
    fueling: barcelona.fuelingNotes,
    tips: barcelona.tips,
  },
  { kind: "neither", slug: "5k", faq: [], pacing: undefined, fueling: "", tips: [] },
];

const viewports = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
];

test.describe("Race page content", () => {
  for (const viewport of viewports) {
    for (const race of races) {
      test(`should show what the JSON-LD describes on a race with ${race.kind} at ${viewport.width}px`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        const racePage = new RacePrepPage(page);
        await racePage.goto(race.slug);

        if (race.pacing) {
          await expect(racePage.pacingHeading).toBeVisible();
          await expect(racePage.pacingHeading).toHaveCount(1);
          await expect(page.getByText(race.pacing.summary, { exact: true })).toBeVisible();
          await expect(racePage.pacingRows).toHaveText(race.pacing.rows);
          for (const text of [race.fueling, ...race.tips]) {
            await expect(page.getByText(text, { exact: true })).toBeVisible();
          }
        } else {
          await expect(racePage.pacingHeading).toHaveCount(0);
        }

        // Visible FAQ = source data = FAQPage JSON-LD. No FAQ means no JSON-LD.
        const questions = race.faq.map((item) => item.question);
        await expect(racePage.faq).toHaveCount(questions.length ? 1 : 0);
        await expect(racePage.faqQuestions).toHaveText(questions);
        await expect
          .poll(async () =>
            (await racePage.jsonLd("FAQPage")).map((node) => node.mainEntity?.map((q) => q.name))
          )
          .toEqual(questions.length ? [questions] : []);
        for (const item of race.faq) {
          await expect(racePage.faq.getByText(item.answer, { exact: true })).toBeVisible();
        }

        const howTos = await racePage.jsonLd("HowTo");
        expect(howTos).toHaveLength(1);
        const steps = howTos[0].step ?? [];
        expect(steps.length).toBeGreaterThan(0);
        await expect(racePage.howToSteps).toHaveText(steps.map((s) => `${s.name}: ${s.text}`));
        await expect(racePage.howToSteps.first()).toBeVisible();

        expect(await racePage.horizontalOverflow()).toBe(0);
      });
    }
  }
});
