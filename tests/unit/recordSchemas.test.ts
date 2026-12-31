import { describe, expect, it } from "vitest";
import {
  gamingDataSchema,
  customFieldSchema,
  personalDataSchema,
  professionalDataSchema,
  profileRecordSchema,
  RECORD_DATA_MAX_BYTES,
  recordTitleSchema,
  socialDataSchema,
} from "../../features/records/schemas";

describe("profile record schemas", () => {
  it("accepts each record type with its own fields", () => {
    const records = [
      { type: "personal", title: "Personal", data: { full_name: "", emails: [], phone_numbers: [], address: "" } },
      { type: "professional", title: "Professional", data: { linkedin_url: "https://example.com", github_url: "", portfolio_url: "http://example.com" } },
      { type: "gaming", title: "Gaming", data: { game_name: "", character_id: "", in_game_name: "", server_region: "", notes: "" } },
      { type: "social", title: "Social", data: { platform: "", url_or_handle: "@example" } },
    ];
    for (const record of records) expect(profileRecordSchema.safeParse(record).success).toBe(true);
  });

  it("rejects mismatched types and extra fields", () => {
    expect(profileRecordSchema.safeParse({ type: "social", title: "Social", data: { game_name: "" } }).success).toBe(false);
    expect(socialDataSchema.safeParse({ platform: "", url_or_handle: "example", extra: "" }).success).toBe(false);
    expect(personalDataSchema.safeParse({ full_name: "", emails: [], phone_numbers: "", address: "" }).success).toBe(false);
  });

  it("limits titles to 1 through 120 characters", () => {
    expect(recordTitleSchema.safeParse("").success).toBe(false);
    expect(recordTitleSchema.safeParse("x".repeat(120)).success).toBe(true);
    expect(recordTitleSchema.safeParse("x".repeat(121)).success).toBe(false);
  });

  it("limits serialized data by UTF-8 byte size", () => {
    const data = { game_name: "", character_id: "", in_game_name: "", server_region: "", notes: "" };
    const overhead = new TextEncoder().encode(JSON.stringify({ ...data, custom: [] })).byteLength;
    expect(gamingDataSchema.safeParse({ ...data, notes: "x".repeat(RECORD_DATA_MAX_BYTES - overhead - 1) }).success).toBe(true);
    expect(gamingDataSchema.safeParse({ ...data, notes: "x".repeat(RECORD_DATA_MAX_BYTES - overhead) }).success).toBe(false);
    expect(gamingDataSchema.safeParse({ ...data, notes: "é".repeat(RECORD_DATA_MAX_BYTES / 2) }).success).toBe(false);
  });

  it("accepts HTTP links and handles while rejecting other URL schemes", () => {
    const professional = { linkedin_url: "", github_url: "", portfolio_url: "" };
    expect(professionalDataSchema.safeParse({ ...professional, portfolio_url: "https://example.com" }).success).toBe(true);
    expect(professionalDataSchema.safeParse({ ...professional, portfolio_url: "ftp://example.com" }).success).toBe(false);
    expect(socialDataSchema.safeParse({ platform: "", url_or_handle: "http://example.com" }).success).toBe(true);
    expect(socialDataSchema.safeParse({ platform: "", url_or_handle: "@example" }).success).toBe(true);
    expect(socialDataSchema.safeParse({ platform: "", url_or_handle: "javascript:example" }).success).toBe(false);
  });

  it("defaults custom fields to an empty array for older records of every type", () => {
    const records = [
      { type: "personal", data: { full_name: "", emails: [], phone_numbers: [], address: "" } },
      { type: "professional", data: { linkedin_url: "", github_url: "", portfolio_url: "" } },
      { type: "gaming", data: { game_name: "", character_id: "", in_game_name: "", server_region: "", notes: "" } },
      { type: "social", data: { platform: "", url_or_handle: "example" } },
    ];
    for (const record of records) {
      const parsed = profileRecordSchema.parse({ ...record, title: "Record" });
      expect(parsed.data.custom).toEqual([]);
    }
  });

  it("validates strict custom fields and their limits", () => {
    const field = { label: "Label", value: "Value", kind: "text" };
    expect(customFieldSchema.safeParse(field).success).toBe(true);
    expect(customFieldSchema.safeParse({ ...field, label: "" }).success).toBe(false);
    expect(customFieldSchema.safeParse({ ...field, label: "x".repeat(61) }).success).toBe(false);
    expect(customFieldSchema.safeParse({ ...field, value: "x".repeat(2000) }).success).toBe(true);
    expect(customFieldSchema.safeParse({ ...field, value: "x".repeat(2001) }).success).toBe(false);
    expect(customFieldSchema.safeParse({ ...field, extra: true }).success).toBe(false);
    expect(customFieldSchema.safeParse({ ...field, kind: "other" }).success).toBe(false);
    expect(customFieldSchema.safeParse({ label: "Link", value: "https://example.com", kind: "link" }).success).toBe(true);
    expect(customFieldSchema.safeParse({ label: "Link", value: "http://example.com", kind: "link" }).success).toBe(true);
    expect(customFieldSchema.safeParse({ label: "Link", value: "ftp://example.com", kind: "link" }).success).toBe(false);
    const data = { platform: "", url_or_handle: "example", custom: Array(50).fill(field) };
    expect(socialDataSchema.safeParse(data).success).toBe(true);
    expect(socialDataSchema.safeParse({ ...data, custom: [...data.custom, field] }).success).toBe(false);
    expect(socialDataSchema.safeParse({ ...data, custom: Array(10).fill({ ...field, value: "x".repeat(2000) }) }).success).toBe(false);
  });
});
