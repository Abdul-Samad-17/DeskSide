import { describe, expect, it } from "vitest";
import { changeVaultPassword, createVault, decryptFile, decryptItem, encryptItem, recoverVault, unlockVault } from "./crypto";

const uid = "user-a", pw = "correct horse battery";

describe("vault crypto", () => {
  it("round-trips items and files and rejects misuse", async () => {
    const { keyring, key } = await createVault(uid, pw);
    const file = new Uint8Array([1, 2, 3, 4]);
    const { row, fileBlob } = await encryptItem(key, uid, "item1", { label: "ID", value: "SECRET-123" }, file);
    expect(JSON.stringify([keyring, row])).not.toContain("SECRET-123");
    const again = await unlockVault(uid, pw, keyring);
    expect(await decryptItem(again, uid, row)).toEqual({ label: "ID", value: "SECRET-123" });
    expect(Array.from(await decryptFile(again, uid, row, fileBlob!))).toEqual([1, 2, 3, 4]);
    await expect(unlockVault(uid, "wrong password!!", keyring)).rejects.toThrow();
    await expect(unlockVault("user-b", pw, keyring)).rejects.toThrow();
    await expect(decryptItem(again, uid, { ...row, id: "item2" })).rejects.toThrow();
    const flipped = (row.ciphertext[0] === "A" ? "B" : "A") + row.ciphertext.slice(1);
    await expect(decryptItem(again, uid, { ...row, ciphertext: flipped })).rejects.toThrow();
    const second = await encryptItem(key, uid, "item1", { label: "ID" });
    expect(second.row.iv).not.toBe(row.iv);
  });

  it("recovers and changes password without losing data", async () => {
    const first = await createVault(uid, pw);
    const { row } = await encryptItem(first.key, uid, "item1", "keep me");
    const rec = await recoverVault(uid, first.recoveryKey.toLowerCase(), "a brand new password", first.keyring);
    expect(await decryptItem(rec.key, uid, row)).toBe("keep me");
    expect(rec.recoveryKey).not.toBe(first.recoveryKey);
    await expect(recoverVault(uid, first.recoveryKey, "x".repeat(12), rec.keyring)).rejects.toThrow();
    await expect(recoverVault(uid, "AAAAA-BBBBB", "x".repeat(12), rec.keyring)).rejects.toThrow();
    const changed = await changeVaultPassword(uid, "a brand new password", "yet another password", rec.keyring);
    expect(await decryptItem(changed.key, uid, row)).toBe("keep me");
  });
});
