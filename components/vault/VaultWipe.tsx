"use client";

import { useRef, useState, type FormEvent } from "react";
import { TurnstileWidget, type TurnstileWidgetHandle } from "@/components/auth/TurnstileWidget";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/vault/styles";
import { wipeVault } from "@/features/vault/wipe";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = { userId: string; onWiped: () => void; onCancel: () => void };

export function VaultWipe({ userId, onWiped, onCancel }: Props) {
  const turnstile = useRef<TurnstileWidgetHandle>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const sendCode = async () => {
    if (!captchaToken) return setError("Complete the security check first.");
    setBusy(true);
    setError("");
    try {
      const client = getSupabaseBrowserClient();
      const address = (await client.auth.getUser()).data.user?.email;
      if (!address) throw new Error("no email");
      const sent = await client.auth.signInWithOtp({
        email: address,
        options: { shouldCreateUser: false, captchaToken },
      });
      if (sent.error) throw sent.error;
      setEmail(address);
    } catch {
      setError("Could not send the code. Wait a minute and try again.");
    } finally {
      turnstile.current?.reset();
      setCaptchaToken(null);
      setBusy(false);
    }
  };

  const wipe = async (event: FormEvent) => {
    event.preventDefault();
    if (word !== "WIPE") return setError("Type WIPE in capital letters to confirm.");
    setBusy(true);
    setError("");
    try {
      await wipeVault(getSupabaseBrowserClient(), userId, email, code);
      onWiped();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not wipe the vault.");
      setBusy(false);
    }
  };

  return (
    <form method="post" onSubmit={wipe} className="space-y-3" aria-busy={busy}>
      <h2 className="font-semibold">Wipe vault</h2>
      <p className="text-sm">
        Only if you lost both your vault password and recovery key. Every vault item and attachment
        is permanently deleted. Your account and profile stay.
      </p>
      <TurnstileWidget ref={turnstile} onTokenChange={setCaptchaToken} />
      <Button type="button" variant="secondary" size="sm" onClick={sendCode} disabled={busy}>
        {email ? "Send a new code" : "Email me a code"}
      </Button>
      {email && (
        <>
          <p role="status" className="text-xs text-[#B7B2A6]">Code sent to {email}.</p>
          <label htmlFor="wipe-code" className="block text-sm">Email code</label>
          <input id="wipe-code" className={inputClass} value={code} onChange={(e) => setCode(e.target.value)}
            inputMode="numeric" autoComplete="one-time-code" required />
          <label htmlFor="wipe-word" className="block text-sm">Type WIPE to confirm</label>
          <input id="wipe-word" className={inputClass} value={word} onChange={(e) => setWord(e.target.value)}
            autoComplete="off" required />
          <Button type="submit" disabled={busy}>{busy ? "Working…" : "Delete everything in my vault"}</Button>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <Button type="button" variant="secondary" size="sm" onClick={onCancel} disabled={busy}>Cancel</Button>
    </form>
  );
}
