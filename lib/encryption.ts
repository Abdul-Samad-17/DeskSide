import crypto from "crypto";

/**
 * Field-level AES-256-GCM Encryption Helper
 * Per 07-security-and-vault.md:
 * - Uses VAULT_ENCRYPTION_KEY from environment variables (64 hex char string or raw key)
 * - Generates a FRESH random 12-byte IV for EVERY single encryption operation
 * - Appends the 16-byte GCM authentication tag to the ciphertext
 * - Returns separate encryptedValue (hex) and iv (hex) to store in encryption_iv column
 */

function getVaultEncryptionKey(): Buffer {
  const hexKey = process.env.VAULT_ENCRYPTION_KEY;
  if (!hexKey) {
    throw new Error("VAULT_ENCRYPTION_KEY environment variable is missing.");
  }

  // Key must be exactly 32 bytes (256 bits)
  if (hexKey.length === 64) {
    return Buffer.from(hexKey, "hex");
  }
  return crypto.createHash("sha256").update(hexKey).digest();
}

export interface EncryptionResult {
  encryptedValue: string; // Hex encoded ciphertext + auth tag
  iv: string; // Hex encoded 12-byte initialization vector
}

/**
 * Encrypts a sensitive string using AES-256-GCM with a fresh random IV.
 */
export function encryptVaultValue(plaintext: string): EncryptionResult {
  const key = getVaultEncryptionKey();
  // Generate fresh random 12-byte (96-bit) IV per NIST GCM recommendation
  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  let encrypted = cipher.update(plaintext, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag().toString("hex");
  // Combine ciphertext + authTag (16 bytes = 32 hex chars)
  const finalEncryptedHex = encrypted + authTag;

  return {
    encryptedValue: finalEncryptedHex,
    iv: iv.toString("hex"),
  };
}

/**
 * Decrypts an AES-256-GCM ciphertext given its hex string and hex IV.
 */
export function decryptVaultValue(encryptedValue: string, ivHex: string): string {
  const key = getVaultEncryptionKey();
  const iv = Buffer.from(ivHex, "hex");

  // Auth tag is the last 32 hex chars (16 bytes)
  const authTagHex = encryptedValue.slice(-32);
  const ciphertextHex = encryptedValue.slice(0, -32);

  const authTag = Buffer.from(authTagHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(ciphertextHex, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}
