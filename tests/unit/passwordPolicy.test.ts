import { describe, expect, it } from "vitest";
import { validateAccountPassword } from "../../lib/auth/password-policy";

describe("account password policy", () => {
  it("accepts a password with 10 characters, lowercase, uppercase, and a number", () => {
    expect(validateAccountPassword("Aa12345678").valid).toBe(true);
  });

  it.each([
    "Aa1234567",
    "AA12345678",
    "aa12345678",
    "Aaabcdefghi",
  ])("rejects a password that misses part of the policy", (password) => {
    expect(validateAccountPassword(password).valid).toBe(false);
  });
});
