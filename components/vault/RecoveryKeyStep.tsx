"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/vault/styles";
import { matchesRecoveryEnding } from "@/features/vault/rules";

type Props = { recoveryKey: string; busy: boolean; error: string; submitLabel: string; onConfirmed: () => void };

/** Shows a new recovery key once; nothing is saved until the user proves they kept it. */
export function RecoveryKeyStep({ recoveryKey, busy, error: saveError, submitLabel, onConfirmed }: Props) {
  const [ending, setEnding] = useState("");
  const [message, setMessage] = useState("");
  const [mismatch, setMismatch] = useState("");
  const error = mismatch || saveError;

  const confirm = (event: FormEvent) => {
    event.preventDefault();
    if (!matchesRecoveryEnding(recoveryKey, ending)) {
      return setMismatch("That does not match the last group of your recovery key.");
    }
    setMismatch("");
    onConfirmed();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(recoveryKey);
      setMessage("Recovery key copied. Paste it somewhere safe.");
    } catch {
      setMessage("Copying failed. Select the key and copy it yourself.");
    }
  };

  const download = () => {
    const text = `DeskSide vault recovery key\n\n${recoveryKey}\n\nKeep this private. Anyone with it and access to your account can open your vault.\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "deskside-recovery-key.txt";
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Recovery key downloaded. Move it somewhere safe.");
  };

  return (
    <form method="post" onSubmit={confirm} className="space-y-3" aria-busy={busy}>
      <h2 className="font-semibold">Save your recovery key</h2>
      <p className="text-sm">
        It is shown only once. If you forget your vault password, this is the only way back in.
        DeskSide cannot recover it for you.
      </p>
      <p className="select-all break-all rounded-xl border border-[#B9895C] bg-[#0F1A28] p-3 font-mono text-sm">
        {recoveryKey}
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
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : submitLabel}</Button>
    </form>
  );
}
