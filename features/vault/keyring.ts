import type { SupabaseClient } from "@supabase/supabase-js";
import type { Keyring } from "./crypto";

// Only wrapped (encrypted) key material is stored. Row-level security limits it to its owner.
const COLUMNS = "version,kdf,pw_salt,pw_iv,pw_wrapped_key,rk_salt,rk_iv,rk_wrapped_key";

export async function loadKeyring(client: SupabaseClient): Promise<Keyring | null> {
  const { data, error } = await client.from("vault_keyrings").select(COLUMNS).maybeSingle();
  if (error) throw new Error("Could not load the vault.");
  return data as Keyring | null;
}

/** Insert only: an existing vault is never overwritten (one keyring per owner). */
export async function saveNewKeyring(client: SupabaseClient, keyring: Keyring): Promise<"saved" | "exists"> {
  const { error } = await client.from("vault_keyrings").insert(keyring);
  if (!error) return "saved";
  if (error.code === "23505") return "exists";
  throw new Error("Could not save the vault.");
}

/** Replaces the wrapped keys, only if they are still the ones this page loaded. */
export async function replaceKeyring(client: SupabaseClient, previous: Keyring, next: Keyring) {
  const { data, error } = await client
    .from("vault_keyrings").update(next).eq("pw_salt", previous.pw_salt).select("version");
  if (error || !data?.length) throw new Error("Could not save the new vault password.");
}
