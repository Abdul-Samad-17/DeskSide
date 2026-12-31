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

function withinDataLimit(value: object) {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength < RECORD_DATA_MAX_BYTES;
}

const dataSizeMessage = "Record data must be smaller than 16,384 bytes.";

export const personalDataSchema = z.strictObject({
  full_name: text,
  emails: z.array(text),
  phone_numbers: z.array(text),
  address: text,
}).refine(withinDataLimit, dataSizeMessage);

export const professionalDataSchema = z.strictObject({
  cv_file_url: optionalUrl,
  profile_photo_url: optionalUrl,
  linkedin_url: optionalUrl,
  github_url: optionalUrl,
  portfolio_url: optionalUrl,
}).refine(withinDataLimit, dataSizeMessage);

export const gamingDataSchema = z.strictObject({
  game_name: text,
  character_id: text,
  in_game_name: text,
  server_region: text,
  notes: text,
}).refine(withinDataLimit, dataSizeMessage);

export const socialDataSchema = z.strictObject({
  platform: text,
  url_or_handle: urlOrHandle,
}).refine(withinDataLimit, dataSizeMessage);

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
