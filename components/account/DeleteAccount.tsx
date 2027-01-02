"use client";

import { useRef, useState, type FormEvent } from "react";
import { TurnstileWidget, type TurnstileWidgetHandle } from "@/components/auth/TurnstileWidget";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/vault/styles";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function DeleteAccount() {
  const turnstile = useRef<TurnstileWidgetHandle>(null);
  const [open, setOpen] = useState(false);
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

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    if (word !== "DELETE") return setError("Type DELETE in capital letters to confirm.");
    setBusy(true);
    setError("");
    try {
      const client = getSupabaseBrowserClient();
      const verified = await client.auth.verifyOtp({ email, token: code.trim(), type: "email" });
      if (verified.error) throw new Error("That code is wrong or has expired.");
      const response = await fetch("/api/account/delete", { method: "POST" });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Could not delete the account.");
      }
      await client.auth.signOut({ scope: "local" });
      window.location.replace("/sign-in");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not delete the account.");
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <>
        <h2 className="font-semibold">Delete account</h2>
        <Button type="button" variant="danger" size="sm" onClick={() => setOpen(true)}>Delete my account…</Button>
      </>
    );
  }
  return (
    <form method="post" onSubmit={remove} className="space-y-3" aria-busy={busy}>
      <h2 className="font-semibold">Delete account</h2>
      <p className="text-sm">
        Permanently deletes your account, records, files and vault. This cannot be undone. Export your
        data first if you want a copy.
      </p>
      <TurnstileWidget ref={turnstile} onTokenChange={setCaptchaToken} />
      <Button type="button" variant="secondary" size="sm" onClick={sendCode} disabled={busy}>
        {email ? "Send a new code" : "Email me a code"}
      </Button>
      {email && (
        <>
          <p role="status" className="text-xs text-[#B7B2A6]">Code sent to {email}.</p>
          <label htmlFor="delete-code" className="block text-sm">Email code</label>
          <input id="delete-code" className={inputClass} value={code} onChange={(e) => setCode(e.target.value)}
            inputMode="numeric" autoComplete="one-time-code" required />
          <label htmlFor="delete-word" className="block text-sm">Type DELETE to confirm</label>
          <input id="delete-word" className={inputClass} value={word} onChange={(e) => setWord(e.target.value)}
            autoComplete="off" required />
          <Button type="submit" variant="danger" disabled={busy}>
            {busy ? "Deleting…" : "Permanently delete my account"}
          </Button>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
    </form>
  );
}
