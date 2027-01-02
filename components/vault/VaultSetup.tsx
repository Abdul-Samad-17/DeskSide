"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { RecoveryKeyStep } from "@/components/vault/RecoveryKeyStep";
import { inputClass } from "@/components/vault/styles";
import { createVaultInWorker } from "@/features/vault/client";
import type { Keyring } from "@/features/vault/crypto";
import { saveNewKeyring } from "@/features/vault/keyring";
import { VAULT_PASSWORD_MIN, vaultPasswordProblem } from "@/features/vault/rules";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = {
  userId: string;
  onReady: (keyring: Keyring, key: CryptoKey) => void;
  onExists: () => void;
};
type Created = { keyring: Keyring; recoveryKey: string; key: CryptoKey };

export function VaultSetup({ userId, onReady, onExists }: Props) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const problem = vaultPasswordProblem(password, confirmation);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      // Nothing is saved yet: first the user must keep the recovery key.
      setCreated(await createVaultInWorker(userId, password));
      setPassword("");
      setConfirmation("");
    } catch {
      setError("Could not create the vault. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!created) return;
    setBusy(true);
    setError("");
    try {
      const outcome = await saveNewKeyring(getSupabaseBrowserClient(), created.keyring);
      if (outcome === "exists") return onExists();
      onReady(created.keyring, created.key);
    } catch {
      setError("Could not save your vault. Your recovery key is still shown; please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <RecoveryKeyStep
        recoveryKey={created.recoveryKey}
        busy={busy}
        error={error}
        submitLabel="I saved it, finish setup"
        onConfirmed={save}
      />
    );
  }

  return (
    <form method="post" onSubmit={create} className="space-y-3" aria-busy={busy}>
      <p className="text-sm">
        Create a vault password of at least {VAULT_PASSWORD_MIN} characters. Use a different one
        from your login password. It never leaves this device.
      </p>
      <label htmlFor="vault-password" className="block text-sm">Vault password</label>
      <PasswordField
        id="vault-password"
        className={inputClass}
        visibilityLabel="vault password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        disabled={busy}
        required
      />
      <label htmlFor="vault-confirm" className="block text-sm">Confirm vault password</label>
      <PasswordField
        id="vault-confirm"
        className={inputClass}
        visibilityLabel="confirmation"
        value={confirmation}
        onChange={(e) => setConfirmation(e.target.value)}
        autoComplete="new-password"
        disabled={busy}
        required
      />
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create vault"}</Button>
    </form>
  );
}
