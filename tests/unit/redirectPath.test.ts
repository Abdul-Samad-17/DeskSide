import { describe, expect, it } from "vitest";
import { getSafeNextPath } from "../../lib/auth/redirect-path";

describe("OAuth next redirect", () => {
  it.each([
    "/desk",
    "/settings?tab=profile",
    "/desk/vault#items",
  ])("allows same-site path %s", (next) => {
    expect(getSafeNextPath(next)).toBe(next);
  });

  it.each([
    null,
    undefined,
    "",
    "desk",
    "//outside.example",
    "///outside.example",
    "https://outside.example/path",
    "/\\outside.example",
  ])("defaults unsafe next value %s to /desk", (next) => {
    expect(getSafeNextPath(next)).toBe("/desk");
  });
});
