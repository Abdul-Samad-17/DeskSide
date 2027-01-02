import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { createVault, type ItemRow } from "./crypto";
import { listItems, openAttachment, saveItem, vaultFileProblem } from "./items";
import { vaultPayloadSchema } from "./payload";

const uid = "user-a";
const payload = { label: "Bank", notes: "", fields: [{ label: "PIN", value: "SECRET-4921", kind: "text" as const }] };

function fakeClient(rows: ItemRow[]) {
  const client = {
    from: () => ({
      insert: (row: ItemRow) => ({ select: async () => (rows.push(row), { data: [row], error: null }) }),
      select: () => ({ order: async () => ({ data: rows, error: null }) }),
    }),
  };
  return client as unknown as SupabaseClient;
}

describe("vault items", () => {
  it("stores only ciphertext and reads it back", async () => {
    const { key } = await createVault(uid, "a long vault password");
    const rows: ItemRow[] = [];
    const client = fakeClient(rows);
    await saveItem(client, key, uid, payload);
    expect(JSON.stringify(rows)).not.toMatch(/SECRET-4921|Bank|PIN/);
    expect((await listItems(client, key, uid)).items.map((i) => i.payload)).toEqual([payload]);

    rows.push({ ...rows[0], id: "tampered" });
    const result = await listItems(client, key, uid);
    expect(result.items).toHaveLength(1);
    expect(result.unreadable).toEqual(["tampered"]);
  });

  it("refuses unsafe or oversized input", () => {
    const withField = (field: object) => vaultPayloadSchema.safeParse({ ...payload, fields: [field] }).success;
    expect(withField({ label: "x", value: "javascript:alert(1)", kind: "link" })).toBe(false);
    expect(withField({ label: "", value: "v", kind: "text" })).toBe(false);
    expect(vaultPayloadSchema.safeParse({ ...payload, fields: Array(51).fill(payload.fields[0]) }).success).toBe(false);
    const huge = Array(20).fill({ label: "x", value: "y".repeat(2000), kind: "text" });
    expect(vaultPayloadSchema.safeParse({ ...payload, fields: huge }).success).toBe(false);
  });
});

describe("vault attachments", () => {
  it("encrypts the file, keeps it through an edit and removes the old object", async () => {
    const { key } = await createVault(uid, "a long vault password");
    const rows: (ItemRow & { file_path?: string | null })[] = [];
    const objects = new Map<string, Blob>();
    const client = {
      from: () => ({
        insert: (row: ItemRow) => ({ select: async () => (rows.push({ ...row }), { data: [row], error: null }) }),
        update: (change: object) => ({
          eq: () => ({ select: async () => (Object.assign(rows[0], change), { data: [rows[0]], error: null }) }),
        }),
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { ...rows[0] }, error: null }) }) }),
      }),
      storage: {
        from: () => ({
          list: async () => ({ data: [], error: null }),
          upload: async (path: string, body: Blob) => (objects.set(path, body), { error: null }),
          download: async (path: string) => ({ data: objects.get(path) ?? null, error: null }),
          remove: async (paths: string[]) => (paths.forEach((p) => objects.delete(p)), { error: null }),
        }),
      },
    } as unknown as SupabaseClient;

    const file = new File(["FILE-SECRET-123"], "scan-of-id.pdf", { type: "application/pdf" });
    const saved = await saveItem(client, key, uid, payload, undefined, file);
    const firstPath = rows[0].file_path!;
    expect(firstPath.startsWith(`${uid}/`)).toBe(true);
    expect(await objects.get(firstPath)!.text()).not.toContain("FILE-SECRET-123");
    expect(JSON.stringify(rows)).not.toContain("scan-of-id");

    await saveItem(client, key, uid, { ...saved.payload, label: "Renamed" }, saved.id);
    expect(objects.size).toBe(1);
    expect(rows[0].file_path).not.toBe(firstPath);
    expect(new TextDecoder().decode(await openAttachment(client, key, uid, saved.id))).toBe("FILE-SECRET-123");

    await saveItem(client, key, uid, saved.payload, saved.id, "remove");
    expect(objects.size).toBe(0);
    expect(rows[0].file_path).toBeNull();
  });

  it("checks type and size", () => {
    expect(vaultFileProblem({ type: "text/html", size: 10 })).toContain("PDF");
    expect(vaultFileProblem({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toContain("5 MB");
    expect(vaultFileProblem({ type: "image/png", size: 5 * 1024 * 1024 })).toBeNull();
  });
});
