import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

const adminHash = bcrypt.hashSync("admin123", 10);
const vaultHash = bcrypt.hashSync("vault123", 10);

console.log("Generated Admin Hash:", adminHash);
console.log("Generated Vault Hash:", vaultHash);

// Escape dollar signs with backslashes for Next.js dotenv parser: \$2b\$10\$...
const escapedAdminHash = adminHash.replace(/\$/g, "\\$");
const escapedVaultHash = vaultHash.replace(/\$/g, "\\$");

const envPath = path.join(process.cwd(), ".env.local");
let content = fs.readFileSync(envPath, "utf8");

content = content.replace(/MAIN_PASSWORD_HASH=.*/, `MAIN_PASSWORD_HASH=${escapedAdminHash}`);
content = content.replace(/VAULT_PASSWORD_HASH=.*/, `VAULT_PASSWORD_HASH=${escapedVaultHash}`);

fs.writeFileSync(envPath, content, "utf8");
console.log(".env.local updated with escaped dollar signs!");
