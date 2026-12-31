import { describe, expect, it } from "vitest";
import { isValidRedirect } from "../utils";

describe("isValidRedirect", () => {
  it.each(["/", "/dashboard", "/plan?easy=6:00&next=https://a.com//b", "/elevation-finder/a-b#map"])(
    "allows the in-app path %s",
    (path) => expect(isValidRedirect(path)).toBe(true)
  );

  it.each([
    "",
    "dashboard",
    "https://evil.com",
    "javascript:alert(1)",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/a/..//evil.com",
  ])("rejects %j", (path) => expect(isValidRedirect(path)).toBe(false));
});
