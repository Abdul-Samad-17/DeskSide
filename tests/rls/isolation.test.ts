import { randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) {
  loadEnvFile(".env.local");
}

if (process.env.ALLOW_DB_TESTS !== "dev") {
  throw new Error("Refusing RLS tests unless ALLOW_DB_TESTS=dev.");
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for RLS tests.`);
  return value;
}

const supabaseUrl = requiredEnv("NEXT_PUBLIC_SUPABASE_URL");
const publishableKey = requiredEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const secretKey = requiredEnv("SUPABASE_SECRET_KEY");
const captchaToken = "XXXX.DUMMY.TOKEN.XXXX";

const admin = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const anonymous = createClient(supabaseUrl, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const storageBuckets = [
  { id: "user-files", contentType: "application/pdf", extension: "pdf" },
  {
    id: "vault-files",
    contentType: "application/octet-stream",
    extension: "bin",
  },
] as const;

type StorageBucket = (typeof storageBuckets)[number]["id"];
type TestUser = {
  id: string;
  email: string;
  password: string;
  client: SupabaseClient;
};
type StorageSeed = { path: string; content: string };
type AmrClaim = { method?: string };

let userA: TestUser | undefined;
let userB: TestUser | undefined;
let recordId = "";
let fileRowId = "";
let fileRowPath = "";
let vaultItemId = "";
let expectedOwnerName = "A private owner";
let expectedRecordTitle = "A private record";
let expectedFileName = "a-private-file.pdf";
let expectedKeyringVersion = 1;
let expectedVaultCiphertext = "A private vault item";
let expectedKeyringCount = 1;
let expectedVaultItemCount = 1;
const storageSeeds = new Map<StorageBucket, StorageSeed>();

function requireUserA(): TestUser {
  if (!userA) throw new Error("Test user A was not created.");
  return userA;
}

function requireUserB(): TestUser {
  if (!userB) throw new Error("Test user B was not created.");
  return userB;
}

async function createTestUser(label: string): Promise<TestUser> {
  const email = `s14-${label}-${randomUUID()}@example.com`;
  const password = randomBytes(32).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;

  const client = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: signInError } = await client.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken },
  });
  if (signInError) {
    const { error: cleanupError } = await admin.auth.admin.deleteUser(
      data.user.id,
    );
    if (cleanupError) throw cleanupError;
    throw signInError;
  }

  return { id: data.user.id, email, password, client };
}

async function cleanupTestUser(userId: string): Promise<void> {
  try {
    for (const { id: bucket } of storageBuckets) {
      const { data, error } = await admin.storage
        .from(bucket)
        .list(userId, { limit: 100 });
      if (error) throw error;

      const paths = (data ?? []).map((file) => `${userId}/${file.name}`);
      if (paths.length > 0) {
        const { error: removeError } = await admin.storage
          .from(bucket)
          .remove(paths);
        if (removeError) throw removeError;
      }
    }
  } finally {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw error;
  }
}

function expectNoRows<T>(result: { data: T[] | null; error: unknown }): void {
  expect(result.data ?? []).toHaveLength(0);
}

function expectInsertDenied(result: {
  data: unknown;
  error: { code?: string } | null;
}): void {
  expect(result.data).toBeNull();
  expect(result.error?.code).toBe("42501");
}

function tokenAmr(accessToken: string): AmrClaim[] {
  const payloadPart = accessToken.split(".")[1];
  if (!payloadPart) throw new Error("Access token has no payload.");
  const payload = JSON.parse(
    Buffer.from(payloadPart, "base64url").toString("utf8"),
  ) as { amr?: AmrClaim[] };
  return payload.amr ?? [];
}

async function assertAdminADataUnchanged(): Promise<void> {
  const a = requireUserA();

  const { data: owners, error: ownersError } = await admin
    .from("owners")
    .select("id, display_name")
    .eq("id", a.id);
  expect(ownersError).toBeNull();
  expect(owners).toHaveLength(1);
  expect(owners?.[0]).toMatchObject({
    id: a.id,
    display_name: expectedOwnerName,
  });

  const { data: records, error: recordsError } = await admin
    .from("records")
    .select("id, owner_id, type, title, data, ai_access")
    .eq("owner_id", a.id);
  expect(recordsError).toBeNull();
  expect(records).toHaveLength(1);
  expect(records?.[0]).toMatchObject({
    id: recordId,
    owner_id: a.id,
    type: "personal",
    title: expectedRecordTitle,
    data: { marker: "A owns this record" },
    ai_access: false,
  });

  const { data: files, error: filesError } = await admin
    .from("files")
    .select("id, owner_id, path, name, mime, size_bytes")
    .eq("owner_id", a.id);
  expect(filesError).toBeNull();
  expect(files).toHaveLength(1);
  expect(files?.[0]).toMatchObject({
    id: fileRowId,
    owner_id: a.id,
    path: fileRowPath,
    name: expectedFileName,
    mime: "application/pdf",
    size_bytes: 12,
  });

  const { data: keyrings, error: keyringsError } = await admin
    .from("vault_keyrings")
    .select(
      "owner_id, version, kdf, pw_salt, pw_iv, pw_wrapped_key, rk_salt, rk_iv, rk_wrapped_key",
    )
    .eq("owner_id", a.id);
  expect(keyringsError).toBeNull();
  expect(keyrings).toHaveLength(expectedKeyringCount);
  if (expectedKeyringCount === 1) {
    expect(keyrings?.[0]).toMatchObject({
      owner_id: a.id,
      version: expectedKeyringVersion,
      kdf: { name: "rls-test" },
      pw_salt: "a-pw-salt",
      pw_iv: "a-pw-iv",
      pw_wrapped_key: "a-pw-wrapped-key",
      rk_salt: "a-rk-salt",
      rk_iv: "a-rk-iv",
      rk_wrapped_key: "a-rk-wrapped-key",
    });
  }

  const { data: vaultItems, error: vaultItemsError } = await admin
    .from("vault_items")
    .select(
      "id, owner_id, version, key_iv, wrapped_item_key, iv, ciphertext, file_path",
    )
    .eq("owner_id", a.id);
  expect(vaultItemsError).toBeNull();
  expect(vaultItems).toHaveLength(expectedVaultItemCount);
  if (expectedVaultItemCount === 1) {
    expect(vaultItems?.[0]).toMatchObject({
      id: vaultItemId,
      owner_id: a.id,
      version: 1,
      key_iv: "a-item-key-iv",
      wrapped_item_key: "a-wrapped-item-key",
      iv: "a-item-iv",
      ciphertext: expectedVaultCiphertext,
      file_path: null,
    });
  }

  for (const { id: bucket } of storageBuckets) {
    const seed = storageSeeds.get(bucket);
    if (!seed) throw new Error(`Missing expected Storage object for ${bucket}.`);

    const { data: objects, error: listError } = await admin.storage
      .from(bucket)
      .list(a.id, { limit: 100 });
    expect(listError).toBeNull();
    expect((objects ?? []).map((file) => file.name).sort()).toEqual([
      seed.path.slice(a.id.length + 1),
    ]);

    const { data: object, error: downloadError } = await admin.storage
      .from(bucket)
      .download(seed.path);
    expect(downloadError).toBeNull();
    expect(object && (await object.text())).toBe(seed.content);
  }
}

describe("S1.4 RLS isolation", () => {
  beforeAll(async () => {
    userA = await createTestUser("a");
    userB = await createTestUser("b");
    const a = requireUserA();

    const { error: ownerError } = await a.client
      .from("owners")
      .update({ display_name: expectedOwnerName })
      .eq("id", a.id);
    if (ownerError) throw ownerError;

    const { data: record, error: recordError } = await a.client
      .from("records")
      .insert({
        type: "personal",
        title: expectedRecordTitle,
        data: { marker: "A owns this record" },
        ai_access: false,
      })
      .select("id")
      .single();
    if (recordError) throw recordError;
    recordId = record.id;

    fileRowPath = `${a.id}/metadata-${randomUUID()}.pdf`;
    const { data: fileRow, error: fileRowError } = await a.client
      .from("files")
      .insert({
        path: fileRowPath,
        name: expectedFileName,
        mime: "application/pdf",
        size_bytes: 12,
      })
      .select("id")
      .single();
    if (fileRowError) throw fileRowError;
    fileRowId = fileRow.id;

    const { error: keyringError } = await a.client.from("vault_keyrings").insert({
      version: expectedKeyringVersion,
      kdf: { name: "rls-test" },
      pw_salt: "a-pw-salt",
      pw_iv: "a-pw-iv",
      pw_wrapped_key: "a-pw-wrapped-key",
      rk_salt: "a-rk-salt",
      rk_iv: "a-rk-iv",
      rk_wrapped_key: "a-rk-wrapped-key",
    });
    if (keyringError) throw keyringError;

    const { data: vaultItem, error: vaultItemError } = await a.client
      .from("vault_items")
      .insert({
        id: randomUUID(),
        version: 1,
        key_iv: "a-item-key-iv",
        wrapped_item_key: "a-wrapped-item-key",
        iv: "a-item-iv",
        ciphertext: expectedVaultCiphertext,
        file_path: null,
      })
      .select("id")
      .single();
    if (vaultItemError) throw vaultItemError;
    vaultItemId = vaultItem.id;

    for (const bucket of storageBuckets) {
      const path = `${a.id}/seed-${randomUUID()}.${bucket.extension}`;
      const content = `A owns ${bucket.id}`;
      const { error } = await a.client.storage.from(bucket.id).upload(
        path,
        Buffer.from(content),
        { contentType: bucket.contentType, upsert: false },
      );
      if (error) throw error;
      storageSeeds.set(bucket.id, { path, content });
    }
  }, 120_000);

  afterAll(async () => {
    let cleanupFailure: unknown;
    for (const user of [userA, userB]) {
      if (!user) continue;
      try {
        await cleanupTestUser(user.id);
      } catch (error) {
        cleanupFailure ??= error;
      }
    }
    if (cleanupFailure !== undefined) throw cleanupFailure;
  }, 120_000);

  it("lets A read and update own data, then replace files by new names", async () => {
    const a = requireUserA();

    const owners = await a.client.from("owners").select("id").eq("id", a.id);
    expect(owners.error).toBeNull();
    expect(owners.data).toHaveLength(1);
    const records = await a.client
      .from("records")
      .select("id")
      .eq("owner_id", a.id);
    expect(records.error).toBeNull();
    expect(records.data).toHaveLength(1);
    const files = await a.client.from("files").select("id").eq("owner_id", a.id);
    expect(files.error).toBeNull();
    expect(files.data).toHaveLength(1);
    const keyrings = await a.client
      .from("vault_keyrings")
      .select("owner_id")
      .eq("owner_id", a.id);
    expect(keyrings.error).toBeNull();
    expect(keyrings.data).toHaveLength(1);
    const vaultItems = await a.client
      .from("vault_items")
      .select("id")
      .eq("owner_id", a.id);
    expect(vaultItems.error).toBeNull();
    expect(vaultItems.data).toHaveLength(1);

    expectedOwnerName = "A updated own owner";
    const ownerUpdate = await a.client
      .from("owners")
      .update({ display_name: expectedOwnerName })
      .eq("id", a.id)
      .select("id")
      .single();
    expect(ownerUpdate.error).toBeNull();

    expectedRecordTitle = "A updated own record";
    const recordUpdate = await a.client
      .from("records")
      .update({ title: expectedRecordTitle })
      .eq("id", recordId)
      .select("id")
      .single();
    expect(recordUpdate.error).toBeNull();

    expectedFileName = "a-updated-metadata.pdf";
    const fileUpdate = await a.client
      .from("files")
      .update({ name: expectedFileName })
      .eq("id", fileRowId)
      .select("id")
      .single();
    expect(fileUpdate.error).toBeNull();

    expectedKeyringVersion = 2;
    const keyringUpdate = await a.client
      .from("vault_keyrings")
      .update({ version: expectedKeyringVersion })
      .eq("owner_id", a.id)
      .select("owner_id")
      .single();
    expect(keyringUpdate.error).toBeNull();

    expectedVaultCiphertext = "A updated own vault item";
    const vaultItemUpdate = await a.client
      .from("vault_items")
      .update({ ciphertext: expectedVaultCiphertext })
      .eq("id", vaultItemId)
      .select("id")
      .single();
    expect(vaultItemUpdate.error).toBeNull();

    for (const bucket of storageBuckets) {
      const oldSeed = storageSeeds.get(bucket.id);
      if (!oldSeed) throw new Error(`Missing expected Storage object for ${bucket.id}.`);

      const { data: listed, error: listError } = await a.client.storage
        .from(bucket.id)
        .list(a.id, { limit: 100 });
      expect(listError).toBeNull();
      expect(listed?.map((file) => file.name)).toContain(
        oldSeed.path.slice(a.id.length + 1),
      );
      const { data: downloaded, error: downloadError } = await a.client.storage
        .from(bucket.id)
        .download(oldSeed.path);
      expect(downloadError).toBeNull();
      expect(downloaded && (await downloaded.text())).toBe(oldSeed.content);

      const newSeed = {
        path: `${a.id}/replacement-${randomUUID()}.${bucket.extension}`,
        content: `A replacement ${bucket.id}`,
      };
      const { error: uploadError } = await a.client.storage
        .from(bucket.id)
        .upload(newSeed.path, Buffer.from(newSeed.content), {
          contentType: bucket.contentType,
          upsert: false,
        });
      expect(uploadError).toBeNull();
      const { error: removeError } = await a.client.storage
        .from(bucket.id)
        .remove([oldSeed.path]);
      expect(removeError).toBeNull();
      storageSeeds.set(bucket.id, newSeed);
    }

    await assertAdminADataUnchanged();
  });

  it("blocks B from reading, inserting, updating, and deleting A's owner row", async () => {
    const a = requireUserA();
    const b = requireUserB();

    expectNoRows(await b.client.from("owners").select("*").eq("id", a.id));
    await assertAdminADataUnchanged();
    expectInsertDenied(
      await b.client
        .from("owners")
        .insert({ id: a.id, display_name: "B spoofed owner" })
        .select("id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("owners")
        .update({ display_name: "B changed owner" })
        .eq("id", a.id)
        .select("id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client.from("owners").delete().eq("id", a.id).select("id"),
    );
    await assertAdminADataUnchanged();
  });

  it("blocks B from reading, inserting, updating, and deleting A's records", async () => {
    const a = requireUserA();
    const b = requireUserB();

    expectNoRows(
      await b.client.from("records").select("*").eq("id", recordId),
    );
    await assertAdminADataUnchanged();
    expectInsertDenied(
      await b.client
        .from("records")
        .insert({
          owner_id: a.id,
          type: "personal",
          title: "B inserted as A",
          data: { marker: "B" },
        })
        .select("id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("records")
        .update({ title: "B changed A's record" })
        .eq("id", recordId)
        .select("id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("records")
        .delete()
        .eq("id", recordId)
        .select("id"),
    );
    await assertAdminADataUnchanged();
  });

  it("blocks B from reading, inserting, updating, and deleting A's file metadata", async () => {
    const a = requireUserA();
    const b = requireUserB();

    expectNoRows(
      await b.client.from("files").select("*").eq("id", fileRowId),
    );
    await assertAdminADataUnchanged();
    expectInsertDenied(
      await b.client
        .from("files")
        .insert({
          owner_id: a.id,
          path: `${a.id}/b-insert-${randomUUID()}.pdf`,
          name: "B inserted as A.pdf",
          mime: "application/pdf",
          size_bytes: 12,
        })
        .select("id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("files")
        .update({ name: "B changed A's metadata.pdf" })
        .eq("id", fileRowId)
        .select("id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("files")
        .delete()
        .eq("id", fileRowId)
        .select("id"),
    );
    await assertAdminADataUnchanged();
  });

  it("blocks B from reading, inserting, updating, and deleting A's keyring", async () => {
    const a = requireUserA();
    const b = requireUserB();

    expectNoRows(
      await b.client
        .from("vault_keyrings")
        .select("*")
        .eq("owner_id", a.id),
    );
    await assertAdminADataUnchanged();
    expectInsertDenied(
      await b.client
        .from("vault_keyrings")
        .insert({
          owner_id: a.id,
          version: 1,
          kdf: { name: "b-test" },
          pw_salt: "b-pw-salt",
          pw_iv: "b-pw-iv",
          pw_wrapped_key: "b-pw-wrapped-key",
          rk_salt: "b-rk-salt",
          rk_iv: "b-rk-iv",
          rk_wrapped_key: "b-rk-wrapped-key",
        })
        .select("owner_id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("vault_keyrings")
        .update({ version: 99 })
        .eq("owner_id", a.id)
        .select("owner_id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("vault_keyrings")
        .delete()
        .eq("owner_id", a.id)
        .select("owner_id"),
    );
    await assertAdminADataUnchanged();
  });

  it("blocks B from reading, inserting, updating, and deleting A's vault items", async () => {
    const a = requireUserA();
    const b = requireUserB();

    expectNoRows(
      await b.client.from("vault_items").select("*").eq("id", vaultItemId),
    );
    await assertAdminADataUnchanged();
    expectInsertDenied(
      await b.client
        .from("vault_items")
        .insert({
          id: randomUUID(),
          owner_id: a.id,
          version: 1,
          key_iv: "b-item-key-iv",
          wrapped_item_key: "b-wrapped-item-key",
          iv: "b-item-iv",
          ciphertext: "B inserted as A",
          file_path: null,
        })
        .select("id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("vault_items")
        .update({ ciphertext: "B changed A's vault item" })
        .eq("id", vaultItemId)
        .select("id"),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await b.client
        .from("vault_items")
        .delete()
        .eq("id", vaultItemId)
        .select("id"),
    );
    await assertAdminADataUnchanged();
  });

  it("blocks B from reading, inserting, updating, deleting, and downloading A's bucket files", async () => {
    const a = requireUserA();
    const b = requireUserB();

    for (const bucket of storageBuckets) {
      const seed = storageSeeds.get(bucket.id);
      if (!seed) throw new Error(`Missing expected Storage object for ${bucket.id}.`);

      expectNoRows(
        await b.client.storage.from(bucket.id).list(a.id, { limit: 100 }),
      );
      await assertAdminADataUnchanged();

      const { error: insertError } = await b.client.storage
        .from(bucket.id)
        .upload(
          `${a.id}/b-insert-${randomUUID()}.${bucket.extension}`,
          Buffer.from("B attempted insert"),
          { contentType: bucket.contentType, upsert: false },
        );
      expect(insertError).not.toBeNull();
      await assertAdminADataUnchanged();

      const { error: updateError } = await b.client.storage
        .from(bucket.id)
        .update(seed.path, Buffer.from("B attempted update"), {
          contentType: bucket.contentType,
        });
      expect(updateError).not.toBeNull();
      await assertAdminADataUnchanged();

      const removeResult = await b.client.storage
        .from(bucket.id)
        .remove([seed.path]);
      if (removeResult.error === null) {
        expect(removeResult.data ?? []).toHaveLength(0);
      }
      await assertAdminADataUnchanged();

      const { data: downloaded, error: downloadError } = await b.client.storage
        .from(bucket.id)
        .download(seed.path);
      expect(downloadError).not.toBeNull();
      expect(downloaded).toBeNull();
      await assertAdminADataUnchanged();
    }
  });

  it("gives anonymous users no table rows or bucket files", async () => {
    const a = requireUserA();

    expectNoRows(
      await anonymous.from("owners").select("*").eq("id", a.id),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await anonymous.from("records").select("*").eq("owner_id", a.id),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await anonymous.from("files").select("*").eq("owner_id", a.id),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await anonymous
        .from("vault_keyrings")
        .select("*")
        .eq("owner_id", a.id),
    );
    await assertAdminADataUnchanged();
    expectNoRows(
      await anonymous.from("vault_items").select("*").eq("owner_id", a.id),
    );
    await assertAdminADataUnchanged();

    for (const { id: bucket } of storageBuckets) {
      const seed = storageSeeds.get(bucket);
      if (!seed) throw new Error(`Missing expected Storage object for ${bucket}.`);

      expectNoRows(
        await anonymous.storage.from(bucket).list(a.id, { limit: 100 }),
      );
      await assertAdminADataUnchanged();
      const { data, error } = await anonymous.storage
        .from(bucket)
        .download(seed.path);
      expect(error).not.toBeNull();
      expect(data).toBeNull();
      await assertAdminADataUnchanged();
    }
  });

  it("rejects direct keyring deletion by A", async () => {
    const a = requireUserA();
    const { error } = await a.client
      .from("vault_keyrings")
      .delete()
      .eq("owner_id", a.id)
      .select("owner_id");
    expect(error).not.toBeNull();
    await assertAdminADataUnchanged();
  });

  it("rejects wipe_vault after A signs in with a password", async () => {
    const a = requireUserA();
    const { data, error } = await a.client.auth.signInWithPassword({
      email: a.email,
      password: a.password,
      options: { captchaToken },
    });
    expect(error).toBeNull();
    if (error) throw error;
    expect(data.session).not.toBeNull();
    expect(
      tokenAmr(data.session.access_token).some((claim) => claim.method === "otp"),
    ).toBe(false);

    const { error: wipeError } = await a.client.rpc("wipe_vault");
    expect(wipeError).not.toBeNull();
    await assertAdminADataUnchanged();
  });

  it("allows wipe_vault after an admin-generated email OTP and checks amr", async () => {
    const a = requireUserA();
    const { data: linkData, error: linkError } =
      await admin.auth.admin.generateLink({
        type: "magiclink",
        email: a.email,
      });
    expect(linkError).toBeNull();
    if (linkError) throw linkError;

    const { data: verified, error: verifyError } = await a.client.auth.verifyOtp({
      email: a.email,
      token: linkData.properties.email_otp,
      type: "email",
      options: { captchaToken },
    });
    expect(verifyError).toBeNull();
    if (verifyError) throw verifyError;
    const accessToken = verified.session?.access_token;
    expect(accessToken).toBeTruthy();
    if (!accessToken) throw new Error("OTP verification returned no access token.");
    expect(tokenAmr(accessToken).some((claim) => claim.method === "otp")).toBe(
      true,
    );

    const { error: wipeError } = await a.client.rpc("wipe_vault");
    expect(wipeError).toBeNull();
    expectedKeyringCount = 0;
    expectedVaultItemCount = 0;
    await assertAdminADataUnchanged();
  });
}, 120_000);
