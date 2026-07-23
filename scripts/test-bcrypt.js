import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

// Generate fresh hash in pure JS without shell string interpolation
const adminHash = bcrypt.hashSync("admin123", 10);
const vaultHash = bcrypt.hashSync("vault123", 10);

console.log("Fresh admin hash:", adminHash);
console.log("Compare admin123:", bcrypt.compareSync("admin123", adminHash));

// Write clean unquoted env lines to .env.local
const envPath = path.join(process.cwd(), ".env.local");
let content = fs.readFileSync(envPath, "utf8");

content = content.replace(/MAIN_PASSWORD_HASH=.*/, `MAIN_PASSWORD_HASH=${adminHash}`);
content = content.replace(/VAULT_PASSWORD_HASH=.*/, `VAULT_PASSWORD_HASH=${vaultHash}`);

fs.writeFileSync(envPath, content, "utf8");
console.log(".env.local updated without quotes!");
