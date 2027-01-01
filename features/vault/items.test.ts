import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { createVault, type ItemRow } from "./crypto";
import { listItems, saveItem } from "./items";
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
