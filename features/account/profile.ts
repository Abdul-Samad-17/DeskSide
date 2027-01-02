import type { SupabaseClient } from "@supabase/supabase-js";
import { makeAvatarPath, validateAvatar } from "./rules";

const BUCKET = "user-files";

export type Profile = { displayName: string; avatarPath: string | null };

export async function loadProfile(client: SupabaseClient, userId: string): Promise<Profile> {
  const { data, error } = await client.from("owners").select("display_name,avatar_path").eq("id", userId).single();
  if (error) throw new Error("Could not load your settings.");
  return { displayName: data.display_name, avatarPath: data.avatar_path };
}

async function updateOwner(client: SupabaseClient, userId: string, values: Record<string, string | null>) {
  const { data, error } = await client.from("owners").update(values).eq("id", userId).select("id");
  if (error || !data?.length) throw new Error("Could not save. Please try again.");
}

export const saveDisplayName = (client: SupabaseClient, userId: string, name: string) =>
  updateOwner(client, userId, { display_name: name.trim() });

export async function downloadAvatar(client: SupabaseClient, path: string) {
  const { data, error } = await client.storage.from(BUCKET).download(path);
  if (error || !data) throw new Error("Could not load your photo.");
  return data;
}

/** Uploads under a new name, points the profile at it, then removes the old file. */
export async function replaceAvatar(client: SupabaseClient, userId: string, file: File, oldPath: string | null) {
  const checked = validateAvatar(file);
  if (!checked.ok) throw new Error(checked.message);
  const bucket = client.storage.from(BUCKET);
  const path = makeAvatarPath(userId, crypto.randomUUID(), checked.extension);
  const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("Could not upload. If you keep 20 files already, remove one first.");
  try {
    await updateOwner(client, userId, { avatar_path: path });
  } catch (problem) {
    await bucket.remove([path]);
    throw problem;
  }
  if (oldPath) await bucket.remove([oldPath]);
  return path;
}
