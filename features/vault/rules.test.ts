import { describe, expect, it } from "vitest";
import { isIdle, matchesRecoveryEnding, VAULT_IDLE_LIMIT_MS, vaultPasswordProblem } from "./rules";

describe("vault rules", () => {
  it("requires length and matching passwords", () => {
    expect(vaultPasswordProblem("short", "short")).toContain("12");
    expect(vaultPasswordProblem("long enough password", "different password")).toContain("match");
    expect(vaultPasswordProblem("long enough password", "long enough password")).toBeNull();
  });
  it("checks the last group of the recovery key forgivingly", () => {
    expect(matchesRecoveryEnding("AAAAA-BBBBB-01XY9", " o1xy9 ")).toBe(true);
    expect(matchesRecoveryEnding("AAAAA-BBBBB-01XY9", "BBBBB")).toBe(false);
    expect(matchesRecoveryEnding("AAAAA-BBBBB-01XY9", "")).toBe(false);
  });
  it("locks after ten idle minutes", () => {
    expect(isIdle(0, VAULT_IDLE_LIMIT_MS - 1)).toBe(false);
    expect(isIdle(0, VAULT_IDLE_LIMIT_MS)).toBe(true);
  });
});
