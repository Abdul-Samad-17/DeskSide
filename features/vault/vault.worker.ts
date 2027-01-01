// Runs the slow password hashing off the main thread, so the page stays responsive.
import { createVault, unlockVault, type Keyring } from "./crypto";

export type VaultRequest =
  | { op: "create"; userId: string; password: string }
  | { op: "unlock"; userId: string; password: string; keyring: Keyring };

self.onmessage = async ({ data }: MessageEvent<VaultRequest>) => {
  try {
    const result =
      data.op === "create"
        ? await createVault(data.userId, data.password)
        : { key: await unlockVault(data.userId, data.password, data.keyring) };
    // The key crosses as a non-extractable CryptoKey; its bytes cannot be read.
    self.postMessage({ ok: true, result });
  } catch (error) {
    // A failed AES-GCM authentication (OperationError) means the password is wrong.
    self.postMessage({ ok: false, wrongPassword: error instanceof Error && error.name === "OperationError" });
  }
};
