import { describe, expect, it } from "vitest";
import { getAuthErrorMessage, MIN_PASSWORD_LENGTH } from "../authErrors";

const message = (code: string) => getAuthErrorMessage({ code }, "Fallback");

describe("getAuthErrorMessage", () => {
  it("gives the same message for every bad-credential code", () => {
    const messages = ["auth/wrong-password", "auth/user-not-found", "auth/invalid-credential"].map(message);
    expect(new Set(messages)).toEqual(new Set(["Invalid email or password. Please try again."]));
  });

  it.each([
    ["auth/too-many-requests", /Too many attempts/],
    ["auth/network-request-failed", /Network error/],
    ["auth/invalid-email", /valid email/],
    ["auth/user-disabled", /disabled/],
  ])("explains %s", (code, expected) => {
    expect(message(code)).toMatch(expected);
  });

  it("states the minimum length for a weak password", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(12);
    expect(message("auth/weak-password")).toContain("at least 12 characters");
  });

  it("falls back for unknown codes and non-Firebase errors", () => {
    expect(message("auth/internal-error")).toBe("Fallback");
    expect(getAuthErrorMessage(new Error("boom"), "Fallback")).toBe("Fallback");
    expect(getAuthErrorMessage(null, "Fallback")).toBe("Fallback");
  });
});
