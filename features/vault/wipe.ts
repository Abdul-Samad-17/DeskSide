import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "vault-files";

/** True when this session was opened with an email code in the last five minutes. */
export function hasFreshEmailCode(amr: unknown, nowSeconds: number) {
  return Array.isArray(amr) && amr.some(
    (entry) => entry?.method === "otp" && Number(entry.timestamp) > nowSeconds - 300,
  );
}

/** Irreversible. Checks the fresh code before touching anything, then removes files, items and keyring. */
export async function wipeVault(client: SupabaseClient, userId: string, email: string, code: string) {
  const verified = await client.auth.verifyOtp({ email, token: code.trim(), type: "email" });
  if (verified.error) throw new Error("That code is wrong or has expired.");

  const { data } = await client.auth.getClaims();
  if (data?.claims.sub !== userId || !hasFreshEmailCode(data.claims.amr, Date.now() / 1000)) {
    throw new Error("The email code was not accepted for a wipe. Nothing was deleted.");
  }

  const bucket = client.storage.from(BUCKET);
  const listed = await bucket.list(userId, { limit: 100 });
  if (listed.error) throw new Error("Could not reach your files. Nothing was deleted.");
  if (listed.data.length) {
    const removed = await bucket.remove(listed.data.map((object) => `${userId}/${object.name}`));
    if (removed.error) throw new Error("Could not delete your files. Request a new code and try again.");
  }
  const { error } = await client.rpc("wipe_vault");
  if (error) throw new Error("Could not wipe the vault. Request a new code and try again.");
}
