import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKETS = ["user-files", "vault-files"] as const;

/** Every object under a prefix. Storage lists one folder level at a time; folders have no id. */
async function listAll(admin: SupabaseClient, bucket: string, prefix: string): Promise<string[]> {
  const paths: string[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 100, offset });
    if (error) throw new Error("Could not list files.");
    for (const entry of data) {
      const path = `${prefix}/${entry.name}`;
      if (entry.id) paths.push(path);
      else paths.push(...(await listAll(admin, bucket, path)));
    }
    if (data.length < 100) return paths;
  }
}

async function removeFiles(admin: SupabaseClient, userId: string) {
  for (const bucket of BUCKETS) {
    const paths = await listAll(admin, bucket, userId);
    if (!paths.length) continue;
    const { error } = await admin.storage.from(bucket).remove(paths);
    if (error) throw new Error("Could not remove files.");
  }
}

/** Irreversible. Files go first; deleting the user then removes every database row by cascade. */
export async function deleteAccount(admin: SupabaseClient, userId: string) {
  // An empty or odd id must never widen what gets removed.
  if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new Error("Invalid user.");
  await removeFiles(admin, userId);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error("Could not delete the account.");
  // Catches anything another open session uploaded in the meantime.
  await removeFiles(admin, userId).catch(() => {});
}
