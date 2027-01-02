"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { RecoveryKeyStep } from "@/components/vault/RecoveryKeyStep";
import { inputClass } from "@/components/vault/styles";
import { changeVaultPasswordInWorker, recoverVaultInWorker, WrongPasswordError } from "@/features/vault/client";
import type { Keyring } from "@/features/vault/crypto";
import { replaceKeyring } from "@/features/vault/keyring";
import { vaultPasswordProblem } from "@/features/vault/rules";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = {
  /** "change" proves the current password; "recover" proves the recovery key. */
  mode: "change" | "recover";
  userId: string;
  keyring: Keyring;
  onDone: (keyring: Keyring, key: CryptoKey) => void;
  onCancel: () => void;
};
type Rewrapped = { keyring: Keyring; recoveryKey: string; key: CryptoKey };

export function VaultNewPassword({ mode, userId, keyring, onDone, onCancel }: Props) {
  const [proof, setProof] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [next, setNext] = useState<Rewrapped | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const proofLabel = mode === "change" ? "Current vault password" : "Recovery key";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = vaultPasswordProblem(password, confirmation);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      const work = mode === "change" ? changeVaultPasswordInWorker : recoverVaultInWorker;
      setNext(await work(userId, proof, password, keyring));
      setProof("");
      setPassword("");
      setConfirmation("");
    } catch (problem) {
      setError(
        problem instanceof WrongPasswordError
          ? `That ${proofLabel.toLowerCase()} is not correct.`
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!next) return;
    setBusy(true);
    setError("");
    try {
      await replaceKeyring(getSupabaseBrowserClient(), keyring, next.keyring);
      onDone(next.keyring, next.key);
    } catch {
      setError("Could not save. Your old password and recovery key still work. Please try again.");
      setBusy(false);
    }
  };

  const cancel = <Button type="button" variant="secondary" size="sm" onClick={onCancel} disabled={busy}>Cancel</Button>;

  if (next) {
    return (
      <div className="space-y-3">
        <p className="text-sm">This new key replaces your old one once you finish.</p>
        <RecoveryKeyStep recoveryKey={next.recoveryKey} busy={busy} error={error}
          submitLabel="I saved it, change password" onConfirmed={save} />
        {cancel}
      </div>
    );
  }

  const field = (id: string, label: string, value: string, set: (v: string) => void, autoComplete: string) => (
    <>
      <label htmlFor={id} className="block text-sm">{label}</label>
      <PasswordField id={id} className={inputClass} visibilityLabel={label.toLowerCase()} value={value}
        onChange={(e) => set(e.target.value)} autoComplete={autoComplete} disabled={busy} required />
    </>
  );

  return (
    <form method="post" onSubmit={submit} className="space-y-3" aria-busy={busy}>
      <h2 className="font-semibold">{mode === "change" ? "Change vault password" : "Recover your vault"}</h2>
      {field("vault-proof", proofLabel, proof, setProof, mode === "change" ? "current-password" : "off")}
      {field("vault-new", "New vault password", password, setPassword, "new-password")}
      {field("vault-new-confirm", "Repeat new password", confirmation, setConfirmation, "new-password")}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{busy ? "Working…" : "Continue"}</Button>
        {cancel}
      </div>
    </form>
  );
}
