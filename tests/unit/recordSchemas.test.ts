import { describe, expect, it } from "vitest";
import {
  gamingDataSchema,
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
      { type: "professional", title: "Professional", data: { cv_file_url: "", profile_photo_url: "", linkedin_url: "https://example.com", github_url: "", portfolio_url: "http://example.com" } },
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
    const overhead = new TextEncoder().encode(JSON.stringify(data)).byteLength;
    expect(gamingDataSchema.safeParse({ ...data, notes: "x".repeat(RECORD_DATA_MAX_BYTES - overhead - 1) }).success).toBe(true);
    expect(gamingDataSchema.safeParse({ ...data, notes: "x".repeat(RECORD_DATA_MAX_BYTES - overhead) }).success).toBe(false);
    expect(gamingDataSchema.safeParse({ ...data, notes: "é".repeat(RECORD_DATA_MAX_BYTES / 2) }).success).toBe(false);
  });

  it("accepts HTTP links and handles while rejecting other URL schemes", () => {
    const professional = { cv_file_url: "", profile_photo_url: "", linkedin_url: "", github_url: "", portfolio_url: "" };
    expect(professionalDataSchema.safeParse({ ...professional, portfolio_url: "https://example.com" }).success).toBe(true);
    expect(professionalDataSchema.safeParse({ ...professional, portfolio_url: "ftp://example.com" }).success).toBe(false);
    expect(socialDataSchema.safeParse({ platform: "", url_or_handle: "http://example.com" }).success).toBe(true);
    expect(socialDataSchema.safeParse({ platform: "", url_or_handle: "@example" }).success).toBe(true);
    expect(socialDataSchema.safeParse({ platform: "", url_or_handle: "javascript:example" }).success).toBe(false);
  });
});
