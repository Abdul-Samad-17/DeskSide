import type { Keyring } from "./crypto";
import type { VaultRequest } from "./vault.worker";

export class WrongPasswordError extends Error {}

function run<T>(request: VaultRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    // One worker per operation, terminated afterwards so nothing lingers in it.
    const worker = new Worker(new URL("./vault.worker.ts", import.meta.url));
    const done = () => worker.terminate();
    worker.onmessage = ({ data }) => {
      done();
      if (data.ok) resolve(data.result as T);
      else reject(data.wrongPassword ? new WrongPasswordError() : new Error("Vault operation failed."));
    };
    worker.onerror = () => {
      done();
      reject(new Error("Vault operation failed."));
    };
    worker.postMessage(request);
  });
}

export const createVaultInWorker = (userId: string, password: string) =>
  run<{ keyring: Keyring; recoveryKey: string; key: CryptoKey }>({ op: "create", userId, password });

export const unlockVaultInWorker = (userId: string, password: string, keyring: Keyring) =>
  run<{ key: CryptoKey }>({ op: "unlock", userId, password, keyring });

type Rewrapped = { keyring: Keyring; recoveryKey: string; key: CryptoKey };

export const changeVaultPasswordInWorker = (userId: string, oldPassword: string, password: string, keyring: Keyring) =>
  run<Rewrapped>({ op: "change", userId, oldPassword, password, keyring });

export const recoverVaultInWorker = (userId: string, recoveryKey: string, password: string, keyring: Keyring) =>
  run<Rewrapped>({ op: "recover", userId, recoveryKey, password, keyring });
