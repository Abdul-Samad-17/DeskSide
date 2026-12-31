import { randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRecord, deleteRecord, listRecords, updateRecord } from "../../features/records/repository";

if (existsSync(".env.local")) loadEnvFile(".env.local");
if (process.env.ALLOW_DB_TESTS !== "dev") throw new Error("Refusing RLS tests unless ALLOW_DB_TESTS=dev.");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const options = { auth: { autoRefreshToken: false, persistSession: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const userIds: string[] = [];

async function signedInUser() {
  const email = `records-${randomUUID()}@example.com`;
  const password = `Aa1-${randomBytes(18).toString("base64url")}`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  userIds.push(created.data.user.id);
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
  const { error } = await client.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken: "XXXX.DUMMY.TOKEN.XXXX" },
  });
  if (error) throw new Error(error.message);
  return { client, id: created.data.user.id };
}

const gaming = (title: string) => ({
  type: "gaming",
  title,
  data: { game_name: "G", character_id: "1", in_game_name: "n", server_region: "r", notes: "" },
});

describe("record functions against the database", () => {
  let a: Awaited<ReturnType<typeof signedInUser>>;
  let b: Awaited<ReturnType<typeof signedInUser>>;

  beforeAll(async () => {
    a = await signedInUser();
    b = await signedInUser();
  });

  afterAll(async () => {
    for (const id of userIds) await admin.auth.admin.deleteUser(id);
  });

  it("creates, lists, updates and deletes the owner's records only", async () => {
    const created = await createRecord(a.client, gaming("Mine"));
    if (!created.ok) throw new Error(created.error);
    const { id } = created.value;

    const row = await admin.from("records").select("owner_id").eq("id", id).single();
    expect(row.data?.owner_id).toBe(a.id);

    const seenByB = await listRecords(b.client, "gaming");
    expect(seenByB.ok && seenByB.value.records).toEqual([]);
    expect(await updateRecord(b.client, id, gaming("Taken"))).toEqual({ ok: false, error: "not_found" });
    expect(await deleteRecord(b.client, id)).toEqual({ ok: false, error: "not_found" });

    const updated = await updateRecord(a.client, id, gaming("Renamed"));
    expect(updated.ok && updated.value.title).toBe("Renamed");
    const listed = await listRecords(a.client, "gaming");
    expect(listed.ok && listed.value.records.map((r) => r.title)).toEqual(["Renamed"]);

    expect(await deleteRecord(a.client, id)).toEqual({ ok: true, value: null });
  });
});
