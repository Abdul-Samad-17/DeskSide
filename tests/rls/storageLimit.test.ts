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
  if (!value) {
    throw new Error(`${name} is required to run the Storage RLS tests.`);
  }
  return value;
}

const supabaseUrl = requiredEnv("NEXT_PUBLIC_SUPABASE_URL");
const publishableKey = requiredEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const secretKey = requiredEnv("SUPABASE_SECRET_KEY");

const admin = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const bucketCases = [
  { bucket: "user-files", contentType: "application/pdf", extension: "pdf" },
  {
    bucket: "vault-files",
    contentType: "application/octet-stream",
    extension: "bin",
  },
] as const;

let userClient!: SupabaseClient;
let testUserId: string | undefined;

describe("Storage per-user bucket limit", () => {
  beforeAll(async () => {
    const email = `storage-limit-${randomUUID()}@example.com`;
    const password = randomBytes(32).toString("base64url");
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) throw error;

    testUserId = data.user.id;
    userClient = createClient(supabaseUrl, publishableKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: signInError } = await userClient.auth.signInWithPassword({
      email,
      password,
    });
    if (signInError) throw signInError;
  });

  afterAll(async () => {
    if (!testUserId) return;

    try {
      for (const { bucket } of bucketCases) {
        const { data, error } = await admin.storage
          .from(bucket)
          .list(testUserId, { limit: 100 });
        if (error) throw error;

        const paths = (data ?? []).map((file) => `${testUserId}/${file.name}`);
        if (paths.length > 0) {
          const { error: removeError } = await admin.storage
            .from(bucket)
            .remove(paths);
          if (removeError) throw removeError;
        }
      }
    } finally {
      const { error } = await admin.auth.admin.deleteUser(testUserId);
      if (error) throw error;
    }
  });

  it.each(bucketCases)(
    "keeps $bucket at 20 when two uploads race at the limit",
    async ({ bucket, contentType, extension }) => {
      if (!testUserId) throw new Error("The RLS test user was not created.");

      const runId = randomUUID();
      const storage = userClient.storage.from(bucket);
      for (let index = 0; index < 19; index += 1) {
        const path = `${testUserId}/limit-${runId}-seed-${index}.${extension}`;
        const { error } = await storage.upload(path, Buffer.from("test object"), {
          contentType,
          upsert: false,
        });
        expect(error).toBeNull();
      }

      const raceResults = await Promise.all(
        ["a", "b"].map((suffix) =>
          storage.upload(
            `${testUserId}/limit-${runId}-race-${suffix}.${extension}`,
            Buffer.from("test object"),
            { contentType, upsert: false },
          ),
        ),
      );
      expect(raceResults.filter((result) => result.error === null)).toHaveLength(1);
      expect(raceResults.filter((result) => result.error !== null)).toHaveLength(1);

      const overflowResult = await storage.upload(
        `${testUserId}/limit-${runId}-overflow.${extension}`,
        Buffer.from("test object"),
        { contentType, upsert: false },
      );
      expect(overflowResult.error).not.toBeNull();

      const { data: files, error: listError } = await storage.list(testUserId, {
        limit: 100,
      });
      expect(listError).toBeNull();
      expect(files).toHaveLength(20);
    },
  );
});
