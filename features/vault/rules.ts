export const VAULT_PASSWORD_MIN = 12;
export const VAULT_IDLE_LIMIT_MS = 10 * 60 * 1000;

/** Returns a message to show, or null when the pair is acceptable. */
export function vaultPasswordProblem(password: string, confirmation: string): string | null {
  if ([...password].length < VAULT_PASSWORD_MIN) return `Use at least ${VAULT_PASSWORD_MIN} characters.`;
  if (password !== confirmation) return "The two passwords do not match.";
  return null;
}

/** The user re-types the last group to show the recovery key was really saved. */
export function matchesRecoveryEnding(recoveryKey: string, typed: string): boolean {
  const clean = (value: string) =>
    value.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const expected = clean(recoveryKey.split("-").at(-1) ?? "");
  return expected.length > 0 && clean(typed) === expected;
}

export const isIdle = (lastActivity: number, now: number) => now - lastActivity >= VAULT_IDLE_LIMIT_MS;
