import type { SupabaseClient } from "@supabase/supabase-js";
import type { VaultItem } from "@/features/vault/items";

/** Everything stored about the profile. Vault data is exported separately, from the unlocked vault. */
export async function profileExport(client: SupabaseClient, userId: string) {
  const [owner, records, files] = await Promise.all([
    client.from("owners").select("display_name,avatar_path,onboarded_at,created_at").eq("id", userId).single(),
    client.from("records").select("id,type,title,data,created_at,updated_at").order("created_at"),
    client.from("files").select("id,path,name,mime,size_bytes,created_at").order("created_at"),
  ]);
  if (owner.error || records.error || files.error) throw new Error("Could not export your data.");
  return { exportedAt: new Date().toISOString(), profile: owner.data, records: records.data, files: files.data };
}

/** Plaintext. Attachments are listed by name only. */
export function vaultExport(items: VaultItem[]) {
  return {
    exportedAt: new Date().toISOString(),
    items: items.map(({ payload }) => ({
      title: payload.label,
      fields: payload.fields,
      notes: payload.notes,
      attachment: payload.file?.name ?? null,
    })),
  };
}

export function downloadJson(filename: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
