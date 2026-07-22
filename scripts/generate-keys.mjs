import crypto from "crypto";
import bcrypt from "bcryptjs";

// Read passwords from command line args or use interactive prompts
const mainPassword = process.argv[2] || "my-secret-main-password";
const vaultPassword = process.argv[3] || "my-ultra-secret-vault-passphrase";

console.log("\n=========================================");
console.log("   DeskSide Secret Key & Hash Generator  ");
console.log("=========================================\n");

// 1. Generate AES-256-GCM encryption key (32 bytes, base64)
const vaultEncryptionKey = crypto.randomBytes(32).toString("base64");

// 2. Generate Session Secret (32 bytes, hex)
const sessionSecret = crypto.randomBytes(32).toString("hex");

// 3. Generate bcrypt hashes (cost factor 10)
const mainPasswordHash = bcrypt.hashSync(mainPassword, 10);
const vaultPasswordHash = bcrypt.hashSync(vaultPassword, 10);

console.log("Generated Secrets:\n");
console.log(`VAULT_ENCRYPTION_KEY="${vaultEncryptionKey}"`);
console.log(`SESSION_SECRET="${sessionSecret}"`);
console.log(`MAIN_PASSWORD_HASH="${mainPasswordHash}"  (for password: "${mainPassword}")`);
console.log(`VAULT_PASSWORD_HASH="${vaultPasswordHash}"  (for passphrase: "${vaultPassword}")\n`);

console.log("Copy and paste these values into your .env.local file!\n");
