import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const hub = "/plan/half-marathon-training-plan";
const path = "/plan/16-week-half-marathon-training-plan";
const heading = "16-Week Half Marathon Training Plan";
const question = "Why is my generated plan shorter than 16 weeks?";
const sibling = "/plan/12-week-half-marathon-training-plan";

test("16-week half guide is linked from the hub and links to the 12-week guide", async ({ page }) => {
  await page.goto(hub);
  const related = page.getByRole("navigation", { name: "Related", exact: true });
  await related.getByRole("link", { name: heading, exact: true }).click();
  await expect(page).toHaveURL(path);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: question })).toBeVisible();
  await expect(page.getByText("Goal Race", { exact: true })).toBeVisible();
  await expect(related.locator(`a[href="${sibling}"]`)).toBeVisible();
});

test("16-week half guide gives a beginner all 16 weeks", async ({ page }) => {
  await page.goto(path);
  await page.getByRole("button", { name: /Beginner/ }).click();
  const raceDate = new Date();
  raceDate.setDate(raceDate.getDate() + 20 * 7);
  await page.locator('input[type="date"]').fill(raceDate.toISOString().split("T")[0]);
  await page.getByRole("button", { name: /Generate My Plan/i }).click();
  await expect(page.locator("[data-week]").first()).toBeVisible();
  const draft = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(draft).toMatch(/totalWeeks\W+16\b/);
});

test("16-week half guide is prerendered and discoverable", async () => {
  const canonical = `https://trainpace.com${path}`;
  const [html, markdown, sitemap, discovery] = await Promise.all([
    readFile(`dist${path}/index.html`, "utf8"),
    readFile(`dist${path}.md`, "utf8"),
    readFile("dist/sitemap.xml", "utf8"),
    readFile("dist/llms.txt", "utf8"),
  ]);

  expect(html).toContain(heading);
  expect(html).toContain(question);
  expect(html).toContain(`href="${canonical}"`);
  expect(html).toContain(`href="${sibling}"`);
  expect(markdown).toContain(sibling);
  expect(sitemap).toContain(`<loc>${canonical}</loc>`);
  expect(discovery).toContain(`${canonical}.md`);
});
