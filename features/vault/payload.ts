import { z } from "zod";

// Everything here is encrypted as one JSON document. Nothing in it is stored in plain columns.
export const VAULT_MAX_FIELDS = 50;
export const VAULT_MAX_BYTES = 32 * 1024; // keeps the ciphertext under the database limit

const isWebLink = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const fieldSchema = z
  .strictObject({
    label: z.string().trim().min(1, "Every field needs a name.").max(60, "Field names are up to 60 characters."),
    value: z.string().max(2000, "Values are up to 2000 characters."),
    kind: z.enum(["text", "link"]),
  })
  .refine((f) => f.kind !== "link" || isWebLink(f.value), "Links must start with http:// or https://.");

export const VAULT_FILE_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"] as const;
export const VAULT_FILE_MAX_BYTES = 5 * 1024 * 1024;

// Set only by saveItem. The file name and type are secret too, so they live inside the encrypted payload.
const fileSchema = z.strictObject({
  name: z.string().min(1).max(200),
  mime: z.enum(VAULT_FILE_TYPES),
  size: z.number().int().positive().max(VAULT_FILE_MAX_BYTES),
});

export const vaultPayloadSchema = z
  .strictObject({
    label: z.string().trim().min(1, "Give the item a title.").max(120, "Titles are up to 120 characters."),
    notes: z.string().max(5000, "Notes are up to 5000 characters."),
    fields: z.array(fieldSchema).max(VAULT_MAX_FIELDS, `An item holds up to ${VAULT_MAX_FIELDS} fields.`),
    file: fileSchema.optional(),
  })
  .refine(
    (payload) => new TextEncoder().encode(JSON.stringify(payload)).length <= VAULT_MAX_BYTES,
    "This item is too large. Split it into two items.",
  );

export type VaultPayload = z.infer<typeof vaultPayloadSchema>;
export type VaultField = VaultPayload["fields"][number];
