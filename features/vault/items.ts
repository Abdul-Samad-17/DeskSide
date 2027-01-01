import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptItem, encryptItem, type ItemRow } from "./crypto";
import { vaultPayloadSchema, type VaultPayload } from "./payload";

// Encryption happens here, in the browser. The database only ever receives ciphertext.
const COLUMNS = "id,key_iv,wrapped_item_key,iv,ciphertext";

export type VaultItem = { id: string; payload: VaultPayload };

export async function listItems(client: SupabaseClient, key: CryptoKey, userId: string) {
  const { data, error } = await client.from("vault_items").select(COLUMNS).order("created_at", { ascending: true });
  if (error) throw new Error("Could not load your items.");

  const items: VaultItem[] = [];
  const unreadable: string[] = [];
  await Promise.all(
    (data as ItemRow[]).map(async (row, index) => {
      try {
        const payload = vaultPayloadSchema.parse(await decryptItem(key, userId, row));
        items[index] = { id: row.id, payload };
      } catch {
        unreadable.push(row.id);
      }
    }),
  );
  return { items: items.filter(Boolean), unreadable };
}

/** Validates, encrypts with a fresh item key and IVs, then inserts or replaces the row. */
export async function saveItem(
  client: SupabaseClient,
  key: CryptoKey,
  userId: string,
  input: unknown,
  existingId?: string,
): Promise<VaultItem> {
  const payload = vaultPayloadSchema.parse(input);
  const id = existingId ?? crypto.randomUUID();
  const { row } = await encryptItem(key, userId, id, payload);

  const table = client.from("vault_items");
  const { data, error } = existingId
    ? await table
        .update({ key_iv: row.key_iv, wrapped_item_key: row.wrapped_item_key, iv: row.iv, ciphertext: row.ciphertext })
        .eq("id", id)
        .select("id")
    : await table.insert(row).select("id");
  if (error || !data?.length) throw new Error("Could not save the item.");
  return { id, payload };
}

export async function deleteItem(client: SupabaseClient, id: string) {
  const { data, error } = await client.from("vault_items").delete().eq("id", id).select("id");
  if (error || !data?.length) throw new Error("Could not delete the item.");
}
