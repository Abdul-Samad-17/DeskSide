import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createRecord, deleteRecord, listRecords, updateRecord } from "../../features/records/repository";

const social = { type: "social", title: "Site", data: { platform: "Web", url_or_handle: "@me" } };
const untouched = () => {
  const from = vi.fn();
  return { client: { from } as unknown as SupabaseClient, from };
};

describe("record repository", () => {
  it("rejects bad input before touching the database", async () => {
    const { client, from } = untouched();
    const bad = [
      createRecord(client, { ...social, owner_id: "someone-else" }),
      createRecord(client, { ...social, ai_access: true }),
      createRecord(client, { ...social, data: { ...social.data, url_or_handle: "javascript:alert(1)" } }),
      updateRecord(client, "not-a-uuid", social),
      deleteRecord(client, "not-a-uuid"),
      listRecords(client, "vault"),
    ];
    for (const result of await Promise.all(bad)) expect(result).toEqual({ ok: false, error: "invalid" });
    expect(from).not.toHaveBeenCalled();
  });

  it("validates rows again when reading them", async () => {
    const rows = [
      { id: "1", ...social, created_at: "a", updated_at: "a" },
      { id: "2", ...social, data: { platform: "Web", url_or_handle: "javascript:alert(1)" } },
    ];
    const query = { select: () => query, eq: () => query, order: async () => ({ data: rows, error: null }) };
    const result = await listRecords({ from: () => query } as unknown as SupabaseClient, "social");
    expect(result.ok && result.value.records.map((r) => r.id)).toEqual(["1"]);
    expect(result.ok && result.value.invalid).toEqual([{ id: "2" }]);
  });
});
