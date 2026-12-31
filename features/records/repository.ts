import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { profileRecordSchema, type ProfileRecord } from "./schemas";

// Ownership is enforced by row-level security: always pass the signed-in user's client,
// never the secret-key client. owner_id is filled in by the database.

export type RecordType = ProfileRecord["type"];
export type StoredRecord = ProfileRecord & { id: string; created_at: string; updated_at: string };
/** A row that no longer passes validation. It is listed so it can be deleted, not displayed. */
export type InvalidRecord = { id: string };

export type RecordError = "invalid" | "not_found" | "failed";
export type Result<T> = { ok: true; value: T } | { ok: false; error: RecordError };

const COLUMNS = "id,type,title,data,created_at,updated_at";
const idSchema = z.uuid();
const typeSchema = z.enum(["personal", "professional", "gaming", "social"]);

const fail = (error: RecordError) => ({ ok: false, error }) as const;
/** 23514 is a check-constraint violation, such as the title or data size limit. */
const fromDatabase = (error: { code?: string }) => fail(error.code === "23514" ? "invalid" : "failed");

function toStored(row: Record<string, unknown>): StoredRecord | null {
  const parsed = profileRecordSchema.safeParse({ type: row.type, title: row.title, data: row.data });
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    id: String(row.id),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function listRecords(
  client: SupabaseClient,
  type: unknown,
): Promise<Result<{ records: StoredRecord[]; invalid: InvalidRecord[] }>> {
  const parsedType = typeSchema.safeParse(type);
  if (!parsedType.success) return fail("invalid");

  const { data, error } = await client
    .from("records")
    .select(COLUMNS)
    .eq("type", parsedType.data)
    .order("created_at", { ascending: true });
  if (error) return fromDatabase(error);

  const records: StoredRecord[] = [];
  const invalid: InvalidRecord[] = [];
  for (const row of data) {
    const stored = toStored(row);
    if (stored) records.push(stored);
    else invalid.push({ id: String(row.id) });
  }
  return { ok: true, value: { records, invalid } };
}

export async function createRecord(client: SupabaseClient, input: unknown): Promise<Result<StoredRecord>> {
  // Strict schemas reject extra keys, so owner_id, id or ai_access cannot be passed in.
  const parsed = profileRecordSchema.safeParse(input);
  if (!parsed.success) return fail("invalid");

  const { type, title, data: fields } = parsed.data;
  const { data, error } = await client
    .from("records")
    .insert({ type, title, data: fields })
    .select(COLUMNS)
    .single();
  if (error) return fromDatabase(error);
  const stored = toStored(data);
  return stored ? { ok: true, value: stored } : fail("failed");
}

/** Replaces the title and data. A record's type cannot be changed. */
export async function updateRecord(
  client: SupabaseClient,
  id: unknown,
  input: unknown,
): Promise<Result<StoredRecord>> {
  const parsedId = idSchema.safeParse(id);
  const parsed = profileRecordSchema.safeParse(input);
  if (!parsedId.success || !parsed.success) return fail("invalid");

  const { type, title, data: fields } = parsed.data;
  const { data, error } = await client
    .from("records")
    .update({ title, data: fields })
    .eq("id", parsedId.data)
    .eq("type", type)
    .select(COLUMNS)
    .maybeSingle();
  if (error) return fromDatabase(error);
  if (!data) return fail("not_found");
  const stored = toStored(data);
  return stored ? { ok: true, value: stored } : fail("failed");
}

export async function deleteRecord(client: SupabaseClient, id: unknown): Promise<Result<null>> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return fail("invalid");

  const { data, error } = await client.from("records").delete().eq("id", parsedId.data).select("id");
  if (error) return fromDatabase(error);
  return data.length ? { ok: true, value: null } : fail("not_found");
}
