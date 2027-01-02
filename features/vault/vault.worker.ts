// Runs the slow password hashing off the main thread, so the page stays responsive.
import { changeVaultPassword, createVault, recoverVault, unlockVault, type Keyring } from "./crypto";

export type VaultRequest =
  | { op: "create"; userId: string; password: string }
  | { op: "unlock"; userId: string; password: string; keyring: Keyring }
  | { op: "change"; userId: string; oldPassword: string; password: string; keyring: Keyring }
  | { op: "recover"; userId: string; recoveryKey: string; password: string; keyring: Keyring };

self.onmessage = async ({ data }: MessageEvent<VaultRequest>) => {
  try {
    let result;
    if (data.op === "create") result = await createVault(data.userId, data.password);
    else if (data.op === "unlock") result = { key: await unlockVault(data.userId, data.password, data.keyring) };
    else if (data.op === "change")
      result = await changeVaultPassword(data.userId, data.oldPassword, data.password, data.keyring);
    else result = await recoverVault(data.userId, data.recoveryKey, data.password, data.keyring);
    // The key crosses as a non-extractable CryptoKey; its bytes cannot be read.
    self.postMessage({ ok: true, result });
  } catch (error) {
    // OperationError: wrong password or recovery key. A mistyped recovery key fails its checksum.
    self.postMessage({ ok: false, wrongPassword: error instanceof Error && (error.name === "OperationError" || error.message === "Invalid recovery key") });
  }
};
