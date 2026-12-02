import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const hub = "/plan/half-marathon-training-plan";
const guides = [
  {
    path: "/plan/12-week-half-marathon-training-plan",
    heading: "12-Week Half Marathon Training Plan",
    question: "What would a three-day training week look like?",
  },
  {
    path: "/plan/16-week-half-marathon-training-plan",
    heading: "16-Week Half Marathon Training Plan",
    question: "Why is my generated plan shorter than 16 weeks?",
  },
];

for (const guide of guides) {
  const sibling = guides.find(({ path }) => path !== guide.path)!;

  test(`${guide.heading} is linked from the hub and links to its sibling`, async ({ page }) => {
    await page.goto(hub);
    const related = page.getByRole("navigation", { name: "Related training plans" });
    await related.getByRole("link", { name: guide.heading, exact: true }).click();
    await expect(page).toHaveURL(guide.path);
    await expect(page.getByRole("heading", { level: 1, name: guide.heading })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { name: guide.question })).toBeVisible();
    await expect(page.getByText("Goal Race", { exact: true })).toBeVisible();
    await expect(related.getByRole("link", { name: sibling.heading })).toHaveAttribute("href", sibling.path);
  });

  test(`${guide.heading} is prerendered and discoverable`, async () => {
    const canonical = `https://trainpace.com${guide.path}`;
    const [html, markdown, sitemap, discovery] = await Promise.all([
      readFile(`dist${guide.path}/index.html`, "utf8"),
      readFile(`dist${guide.path}.md`, "utf8"),
      readFile("dist/sitemap.xml", "utf8"),
      readFile("dist/llms.txt", "utf8"),
    ]);
    expect(html).toContain(guide.heading);
    expect(html).toContain(guide.question);
    expect(html).toContain(`href="${canonical}"`);
    expect(html).toContain(`href="${sibling.path}"`);
    expect(markdown).toContain(sibling.path);
    expect(sitemap).toContain(`<loc>${canonical}</loc>`);
    expect(discovery).toContain(`${canonical}.md`);
  });
}
