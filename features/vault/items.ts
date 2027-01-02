import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptFile, decryptItem, encryptItem, type ItemRow } from "./crypto";
import { VAULT_FILE_MAX_BYTES, VAULT_FILE_TYPES, vaultPayloadSchema, type VaultPayload } from "./payload";

// Encryption happens here, in the browser. The database and storage only ever receive ciphertext.
const COLUMNS = "id,key_iv,wrapped_item_key,iv,ciphertext";
const BUCKET = "vault-files";
/** The bucket allows 20 files. One slot stays free, because every save re-uploads the attachment. */
export const VAULT_MAX_ATTACHMENTS = 19;

export type VaultItem = { id: string; payload: VaultPayload };
/** A new file, "remove" to detach, or undefined to keep what the item has. */
export type FileChange = File | "remove" | undefined;
/** Errors whose message is meant for the user. */
export class VaultFileError extends Error {}

type StoredRow = ItemRow & { file_path: string | null };

export function vaultFileProblem(file: { size: number; type: string }): string | null {
  if (!(VAULT_FILE_TYPES as readonly string[]).includes(file.type)) return "Attach a PDF, PNG, JPEG or WebP file.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > VAULT_FILE_MAX_BYTES) return "Files can be up to 5 MB.";
  return null;
}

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

async function storedRow(client: SupabaseClient, id: string): Promise<StoredRow> {
  const { data, error } = await client.from("vault_items").select(`${COLUMNS},file_path`).eq("id", id).maybeSingle();
  if (error || !data) throw new Error("Could not find the item.");
  return data as StoredRow;
}

/** Downloads and decrypts an item's attachment. */
export async function openAttachment(client: SupabaseClient, key: CryptoKey, userId: string, id: string) {
  const row = await storedRow(client, id);
  if (!row.file_path) throw new VaultFileError("This item has no attachment.");
  const { data, error } = await client.storage.from(BUCKET).download(row.file_path);
  if (error || !data) throw new VaultFileError("Could not download the attachment.");
  try {
    return await decryptFile(key, userId, row, new Uint8Array(await data.arrayBuffer()));
  } catch {
    throw new VaultFileError("The attachment is damaged and cannot be opened.");
  }
}

const removeObject = async (client: SupabaseClient, path: string) => {
  // Best effort: a leftover object is unreadable without its item key.
  await client.storage.from(BUCKET).remove([path]);
};

/** Validates, encrypts with a fresh item key and IVs, then inserts or replaces the row and its file. */
export async function saveItem(
  client: SupabaseClient,
  key: CryptoKey,
  userId: string,
  input: VaultPayload,
  existingId?: string,
  change?: FileChange,
): Promise<VaultItem> {
  const old = existingId ? await storedRow(client, existingId) : null;
  const id = existingId ?? crypto.randomUUID();

  const draft: VaultPayload = { label: input.label, notes: input.notes, fields: input.fields };
  let bytes: Uint8Array<ArrayBuffer> | undefined;
  if (change && change !== "remove") {
    const problem = vaultFileProblem(change);
    if (problem) throw new VaultFileError(problem);
    if (!old?.file_path) {
      const { data, error } = await client.storage.from(BUCKET).list(userId, { limit: 100 });
      if (error) throw new VaultFileError("Could not check your file space.");
      if (data.length >= VAULT_MAX_ATTACHMENTS) {
        throw new VaultFileError(`You can keep ${VAULT_MAX_ATTACHMENTS} attachments. Remove one first.`);
      }
    }
    bytes = new Uint8Array(await change.arrayBuffer());
    draft.file = { name: change.name.slice(-200), mime: change.type as (typeof VAULT_FILE_TYPES)[number], size: change.size };
  } else if (change !== "remove" && old?.file_path) {
    // A new item key is used on every save, so a kept file is re-encrypted with it.
    const previous = vaultPayloadSchema.parse(await decryptItem(key, userId, old));
    bytes = await openAttachment(client, key, userId, id);
    draft.file = previous.file;
  }

  const payload = vaultPayloadSchema.parse(draft);
  const { row, fileBlob } = await encryptItem(key, userId, id, payload, bytes);

  let path: string | null = null;
  if (fileBlob) {
    path = `${userId}/${crypto.randomUUID()}.bin`;
    const body = new Blob([fileBlob], { type: "application/octet-stream" });
    const { error } = await client.storage.from(BUCKET).upload(path, body, {
      contentType: "application/octet-stream",
      upsert: false,
    });
    if (error) throw new VaultFileError("Could not upload the attachment.");
  }

  const { id: _id, ...columns } = row;
  const table = client.from("vault_items");
  const { data, error } = existingId
    ? await table.update({ ...columns, file_path: path }).eq("id", _id).select("id")
    : await table.insert({ ...row, file_path: path }).select("id");
  if (error || !data?.length) {
    if (path) await removeObject(client, path);
    throw new Error("Could not save the item.");
  }
  if (old?.file_path) await removeObject(client, old.file_path);
  return { id, payload };
}

export async function deleteItem(client: SupabaseClient, id: string) {
  const { data, error } = await client.from("vault_items").delete().eq("id", id).select("id,file_path");
  if (error || !data?.length) throw new Error("Could not delete the item.");
  const path = (data[0] as { file_path?: string | null }).file_path;
  if (path) await removeObject(client, path);
}
