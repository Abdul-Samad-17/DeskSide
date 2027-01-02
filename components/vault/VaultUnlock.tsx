"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { inputClass } from "@/components/vault/styles";
import { unlockVaultInWorker, WrongPasswordError } from "@/features/vault/client";
import type { Keyring } from "@/features/vault/crypto";

type Props = {
  userId: string;
  keyring: Keyring;
  onUnlock: (key: CryptoKey) => void;
  onRecover: () => void;
  onWipe: () => void;
};

export function VaultUnlock({ userId, keyring, onUnlock, onRecover, onWipe }: Props) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const unlock = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onUnlock((await unlockVaultInWorker(userId, password, keyring)).key);
    } catch (problem) {
      setError(
        problem instanceof WrongPasswordError
          ? "That vault password is not correct."
          : "Could not unlock the vault. Please try again.",
      );
      setBusy(false);
    }
  };

  return (
    <form method="post" onSubmit={unlock} className="space-y-3" aria-busy={busy}>
      <label htmlFor="vault-password" className="block text-sm">Vault password</label>
      <PasswordField
        id="vault-password"
        className={inputClass}
        visibilityLabel="vault password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        disabled={busy}
        required
      />
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Unlocking…" : "Unlock"}</Button>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={onRecover} disabled={busy}>Use recovery key</Button>
        <Button type="button" variant="secondary" size="sm" onClick={onWipe} disabled={busy}>Lost both?</Button>
      </div>
    </form>
  );
}
