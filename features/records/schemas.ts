import { z } from "zod";

export const RECORD_TITLE_MAX_LENGTH = 120;
export const RECORD_DATA_MAX_BYTES = 16_384;

const text = z.string();
const httpUrl = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}, "Use an http or https URL.");
const optionalUrl = z.union([z.literal(""), httpUrl]);
const urlOrHandle = z.union([
  httpUrl,
  z.string().regex(/^@?[a-zA-Z0-9_.-]+$/, "Use an http or https URL or a handle."),
]);

export const customFieldSchema = z.discriminatedUnion("kind", [
  z.strictObject({ label: z.string().min(1).max(60), value: z.string().max(2000), kind: z.literal("text") }),
  z.strictObject({ label: z.string().min(1).max(60), value: httpUrl.refine((value) => value.length <= 2000, "Value must be at most 2,000 characters."), kind: z.literal("link") }),
]);

const custom = z.array(customFieldSchema).max(50).default([]);
export type CustomField = z.infer<typeof customFieldSchema>;

export function withinRecordDataLimit(value: object) {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength < RECORD_DATA_MAX_BYTES;
}

export const RECORD_DATA_SIZE_MESSAGE = "Record data must be smaller than 16 KB. Remove some text or custom fields and try again.";

export const personalDataSchema = z.strictObject({
  full_name: text,
  emails: z.array(text),
  phone_numbers: z.array(text),
  address: text,
  custom,
}).refine(withinRecordDataLimit, RECORD_DATA_SIZE_MESSAGE);

export const professionalDataSchema = z.strictObject({
  linkedin_url: optionalUrl,
  github_url: optionalUrl,
  portfolio_url: optionalUrl,
  custom,
}).refine(withinRecordDataLimit, RECORD_DATA_SIZE_MESSAGE);

export const gamingDataSchema = z.strictObject({
  game_name: text,
  character_id: text,
  in_game_name: text,
  server_region: text,
  notes: text,
  custom,
}).refine(withinRecordDataLimit, RECORD_DATA_SIZE_MESSAGE);

export const socialDataSchema = z.strictObject({
  platform: text,
  url_or_handle: z.union([z.literal(""), urlOrHandle]),
  custom,
}).refine(withinRecordDataLimit, RECORD_DATA_SIZE_MESSAGE);

export const recordTitleSchema = z.string().refine(
  (value) => Array.from(value).length >= 1 && Array.from(value).length <= RECORD_TITLE_MAX_LENGTH,
  "Title must contain between 1 and 120 characters.",
);

export const profileRecordSchema = z.union([
  z.strictObject({ type: z.literal("personal"), title: recordTitleSchema, data: personalDataSchema }),
  z.strictObject({ type: z.literal("professional"), title: recordTitleSchema, data: professionalDataSchema }),
  z.strictObject({ type: z.literal("gaming"), title: recordTitleSchema, data: gamingDataSchema }),
  z.strictObject({ type: z.literal("social"), title: recordTitleSchema, data: socialDataSchema }),
]);

export type ProfileRecord = z.infer<typeof profileRecordSchema>;
