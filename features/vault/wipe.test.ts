import { describe, expect, it } from "vitest";
import { hasFreshEmailCode } from "./wipe";

describe("hasFreshEmailCode", () => {
  it("accepts only a recent otp entry", () => {
    expect(hasFreshEmailCode([{ method: "otp", timestamp: 900 }], 1000)).toBe(true);
    expect(hasFreshEmailCode([{ method: "otp", timestamp: 600 }], 1000)).toBe(false);
    expect(hasFreshEmailCode([{ method: "password", timestamp: 999 }], 1000)).toBe(false);
    expect(hasFreshEmailCode(undefined, 1000)).toBe(false);
  });
});
