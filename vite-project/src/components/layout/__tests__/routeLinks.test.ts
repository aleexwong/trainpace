import { expect, it } from "vitest";
import marathonData from "@/data/marathon-data.json";
import { ROUTE_LINKS } from "../routeLinks";

it("nav route links match marathon-data.json", () => {
  const nav = Object.fromEntries(ROUTE_LINKS.map((l) => [l.href, l.label]));
  const data = Object.fromEntries(
    Object.entries(marathonData).map(([slug, r]) => [`/preview-route/${slug}`, r.name])
  );
  expect(nav).toEqual(data);
});
