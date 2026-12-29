// DeskSide vault crypto. Reviewed reference: do not change algorithms, parameters or context strings.
import { argon2id } from "hash-wasm";

export const KDF = { alg: "argon2id", m: 65536, t: 3, p: 1 } as const;
export type Sealed = { iv: string; ct: string };
type Bytes = Uint8Array<ArrayBuffer>;

const enc = new TextEncoder();
const dec = new TextDecoder();
export const random = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n));
export const toB64 = (b: Uint8Array) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
export const fromB64 = (s: string): Bytes => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const aesKey = (raw: Bytes) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);

async function seal(key: CryptoKey, data: Bytes, context: string): Promise<Sealed> {
  const iv = random(12);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(context) }, key, data);
  return { iv: toB64(iv), ct: toB64(new Uint8Array(ct)) };
}
async function open(key: CryptoKey, box: Sealed, context: string): Promise<Bytes> {
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(box.iv), additionalData: enc.encode(context) }, key, fromB64(box.ct));
  return new Uint8Array(pt);
}

async function passwordKey(password: string, salt: Bytes) {
  const raw = await argon2id({
    password: password.normalize("NFKC"), salt, memorySize: KDF.m, iterations: KDF.t,
    parallelism: KDF.p, hashLength: 32, outputType: "binary",
  });
  return aesKey(new Uint8Array(raw));
}
async function recoveryKeyToAes(secret: Bytes, salt: Bytes) {
  const base = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt, info: enc.encode("deskside/recovery/v1") },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

// Recovery key text: Crockford Base32 of 32 random bytes plus 2 checksum bytes.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function base32(b: Uint8Array) {
  let bits = 0, value = 0, out = "";
  for (const x of b) {
    value = (value << 8) | x; bits += 8;
    while (bits >= 5) { out += ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}
function unbase32(s: string): Bytes {
  let bits = 0, value = 0; const out: number[] = [];
  for (const c of s) {
    const i = ALPHABET.indexOf(c);
    if (i < 0) throw new Error("Invalid recovery key");
    value = (value << 5) | i; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
async function checksum(b: Bytes) { return new Uint8Array(await crypto.subtle.digest("SHA-256", b)).slice(0, 2); }
async function formatRecoveryKey(secret: Bytes) {
  const full = new Uint8Array([...secret, ...(await checksum(secret))]);
  return base32(full).match(/.{1,5}/g)!.join("-");
}
async function parseRecoveryKey(text: string): Promise<Bytes> {
  const clean = text.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const full = unbase32(clean);
  if (full.length !== 34) throw new Error("Invalid recovery key");
  const secret = full.slice(0, 32), sum = await checksum(secret);
  if (sum[0] !== full[32] || sum[1] !== full[33]) throw new Error("Invalid recovery key");
  return secret;
}

export type Keyring = {
  version: 1; kdf: typeof KDF;
  pw_salt: string; pw_iv: string; pw_wrapped_key: string;
  rk_salt: string; rk_iv: string; rk_wrapped_key: string;
};
const pwContext = (uid: string) => `vk:pw:${uid}:v1`;
const rkContext = (uid: string) => `vk:rk:${uid}:v1`;

// The raw vault key exists only inside these functions; callers get a non-extractable CryptoKey.
async function buildKeyring(uid: string, password: string, vaultKey: Bytes) {
  const pwSalt = random(16), rkSalt = random(16), secret = random(32);
  const pw = await seal(await passwordKey(password, pwSalt), vaultKey, pwContext(uid));
  const rk = await seal(await recoveryKeyToAes(secret, rkSalt), vaultKey, rkContext(uid));
  const keyring: Keyring = {
    version: 1, kdf: KDF,
    pw_salt: toB64(pwSalt), pw_iv: pw.iv, pw_wrapped_key: pw.ct,
    rk_salt: toB64(rkSalt), rk_iv: rk.iv, rk_wrapped_key: rk.ct,
  };
  return { keyring, recoveryKey: await formatRecoveryKey(secret), key: await aesKey(vaultKey) };
}
const openWithPassword = async (uid: string, password: string, k: Keyring) =>
  open(await passwordKey(password, fromB64(k.pw_salt)), { iv: k.pw_iv, ct: k.pw_wrapped_key }, pwContext(uid));

export const createVault = (uid: string, password: string) => buildKeyring(uid, password, random(32));

export async function unlockVault(uid: string, password: string, k: Keyring): Promise<CryptoKey> {
  return aesKey(await openWithPassword(uid, password, k));
}
/** Issues a new recovery key too. */
export async function changeVaultPassword(uid: string, oldPassword: string, newPassword: string, k: Keyring) {
  return buildKeyring(uid, newPassword, await openWithPassword(uid, oldPassword, k));
}
/** Issues a new recovery key too. */
export async function recoverVault(uid: string, recoveryKey: string, newPassword: string, k: Keyring) {
  const aes = await recoveryKeyToAes(await parseRecoveryKey(recoveryKey), fromB64(k.rk_salt));
  const vaultKey = await open(aes, { iv: k.rk_iv, ct: k.rk_wrapped_key }, rkContext(uid));
  return buildKeyring(uid, newPassword, vaultKey);
}

export type ItemRow = { id: string; key_iv: string; wrapped_item_key: string; iv: string; ciphertext: string };
const ikContext = (uid: string, id: string) => `ik:${uid}:${id}:v1`;
const itemContext = (uid: string, id: string) => `item:${uid}:${id}:v1`;
const fileContext = (uid: string, id: string) => `file:${uid}:${id}:v1`;

async function itemKeyOf(vault: CryptoKey, uid: string, row: ItemRow) {
  return aesKey(await open(vault, { iv: row.key_iv, ct: row.wrapped_item_key }, ikContext(uid, row.id)));
}
/** New item, or a re-encryption with a fresh item key. If the item has a file, re-encrypt the file as well. */
export async function encryptItem(vault: CryptoKey, uid: string, id: string, payload: unknown, file?: Bytes) {
  const rawItemKey = random(32), itemKey = await aesKey(rawItemKey);
  const wrapped = await seal(vault, rawItemKey, ikContext(uid, id));
  const body = await seal(itemKey, new Uint8Array(enc.encode(JSON.stringify(payload))), itemContext(uid, id));
  const row: ItemRow = { id, key_iv: wrapped.iv, wrapped_item_key: wrapped.ct, iv: body.iv, ciphertext: body.ct };
  let fileBlob: Bytes | undefined;
  if (file) {
    const box = await seal(itemKey, file, fileContext(uid, id));
    fileBlob = new Uint8Array([...fromB64(box.iv), ...fromB64(box.ct)]); // 12-byte IV, then ciphertext
  }
  return { row, fileBlob };
}
export async function decryptItem<T>(vault: CryptoKey, uid: string, row: ItemRow): Promise<T> {
  const bytes = await open(await itemKeyOf(vault, uid, row), { iv: row.iv, ct: row.ciphertext }, itemContext(uid, row.id));
  return JSON.parse(dec.decode(bytes)) as T;
}
export async function decryptFile(vault: CryptoKey, uid: string, row: ItemRow, blob: Bytes): Promise<Bytes> {
  return open(await itemKeyOf(vault, uid, row), { iv: toB64(blob.slice(0, 12)), ct: toB64(blob.slice(12)) }, fileContext(uid, row.id));
}
