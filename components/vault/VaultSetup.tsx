"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { inputClass } from "@/components/vault/styles";
import { createVaultInWorker } from "@/features/vault/client";
import type { Keyring } from "@/features/vault/crypto";
import { saveNewKeyring } from "@/features/vault/keyring";
import { matchesRecoveryEnding, VAULT_PASSWORD_MIN, vaultPasswordProblem } from "@/features/vault/rules";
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
  const [ending, setEnding] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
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

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!created) return;
    if (!matchesRecoveryEnding(created.recoveryKey, ending)) {
      return setError("That does not match the last group of your recovery key.");
    }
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

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(created!.recoveryKey);
      setMessage("Recovery key copied. Paste it somewhere safe.");
    } catch {
      setMessage("Copying failed. Select the key and copy it yourself.");
    }
  };

  const download = () => {
    const text = `DeskSide vault recovery key\n\n${created!.recoveryKey}\n\nKeep this private. Anyone with it and access to your account can open your vault.\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "deskside-recovery-key.txt";
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Recovery key downloaded. Move it somewhere safe.");
  };

  if (created) {
    return (
      <form method="post" onSubmit={save} className="space-y-3" aria-busy={busy}>
        <h2 className="font-semibold">Save your recovery key</h2>
        <p className="text-sm">
          It is shown only once. If you forget your vault password, this is the only way back in.
          DeskSide cannot recover it for you.
        </p>
        <p className="select-all break-all rounded-xl border border-[#B9895C] bg-[#0F1A28] p-3 font-mono text-sm">
          {created.recoveryKey}
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={copy}>Copy</Button>
          <Button type="button" variant="secondary" size="sm" onClick={download}>Download</Button>
        </div>
        {message && <p role="status" className="text-xs text-[#B7B2A6]">{message}</p>}
        <label htmlFor="recovery-ending" className="block text-sm">Type the last 5 characters to confirm</label>
        <input
          id="recovery-ending"
          className={inputClass}
          value={ending}
          onChange={(e) => setEnding(e.target.value)}
          autoComplete="off"
          required
        />
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "I saved it, finish setup"}</Button>
      </form>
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
