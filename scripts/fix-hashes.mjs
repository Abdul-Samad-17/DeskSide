import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

const adminHash = bcrypt.hashSync("admin123", 10);
const vaultHash = bcrypt.hashSync("vault123", 10);

console.log("admin123 hash:", adminHash);
console.log("vault123 hash:", vaultHash);

const envPath = path.join(process.cwd(), ".env.local");
let content = fs.readFileSync(envPath, "utf8");

content = content.replace(/MAIN_PASSWORD_HASH=.*/, `MAIN_PASSWORD_HASH='${adminHash}'`);
content = content.replace(/VAULT_PASSWORD_HASH=.*/, `VAULT_PASSWORD_HASH='${vaultHash}'`);

fs.writeFileSync(envPath, content, "utf8");
console.log(".env.local updated successfully!");
