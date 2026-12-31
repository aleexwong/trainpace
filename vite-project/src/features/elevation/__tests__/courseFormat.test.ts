import { expect, it } from "vitest";
import marathonData from "@/data/marathon-data.json";
import { courseDescription } from "../courseFormat";

it("keeps every course description within 160 characters", () => {
  const tooLong = Object.values(marathonData)
    .map(courseDescription)
    .filter((d) => d.length > 160);
  expect(tooLong).toEqual([]);
});
