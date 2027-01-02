"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { TurnstileWidget, type TurnstileWidgetHandle } from "@/components/auth/TurnstileWidget";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { inputClass } from "@/components/vault/styles";
import { ACCOUNT_PASSWORD_REQUIREMENT, validateAccountPassword } from "@/lib/auth/password-policy";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function ChangePasswordForm() {
  const turnstile = useRef<TurnstileWidgetHandle>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setNotice("");
    if (!validateAccountPassword(password).valid) return setError(ACCOUNT_PASSWORD_REQUIREMENT);
    if (password !== confirmation) return setError("The two new passwords do not match.");
    if (!captchaToken) return setError("Complete the security check first.");
    setBusy(true);
    setError("");
    try {
      const client = getSupabaseBrowserClient();
      const email = (await client.auth.getUser()).data.user?.email;
      if (!email) throw new Error("Please sign in again.");
      // Proves the person at the keyboard knows the current password.
      const check = await client.auth.signInWithPassword({ email, password: current, options: { captchaToken } });
      if (check.error) throw new Error("Your current password was not accepted.");
      const update = await client.auth.updateUser({ password });
      if (update.error) throw new Error("Could not change the password. Try a different one.");
      setCurrent("");
      setPassword("");
      setConfirmation("");
      const others = await client.auth.signOut({ scope: "others" });
      setNotice(
        others.error
          ? "Password changed, but other devices are still signed in. Use “Sign out everywhere” below."
          : "Password changed. Other devices were signed out.",
      );
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not change the password.");
    } finally {
      turnstile.current?.reset();
      setCaptchaToken(null);
      setBusy(false);
    }
  };

  const field = (id: string, label: string, value: string, set: (v: string) => void, autoComplete: string) => (
    <>
      <label htmlFor={id} className="block text-sm">{label}</label>
      <PasswordField id={id} className={inputClass} visibilityLabel={label.toLowerCase()} value={value}
        onChange={(e) => set(e.target.value)} autoComplete={autoComplete} disabled={busy} required />
    </>
  );

  return (
    <form method="post" onSubmit={submit} className="space-y-3" aria-busy={busy}>
      <h2 className="font-semibold">Login password</h2>
      <p className="text-xs text-[#B7B2A6]">This does not change your vault password.</p>
      {field("current-password", "Current password", current, setCurrent, "current-password")}
      {field("new-password", "New password", password, setPassword, "new-password")}
      {field("repeat-password", "Repeat new password", confirmation, setConfirmation, "new-password")}
      <TurnstileWidget ref={turnstile} onTokenChange={setCaptchaToken} />
      <Button type="submit" size="sm" disabled={busy}>{busy ? "Working…" : "Change password"}</Button>
      {notice && <p role="status" className="text-sm">{notice}</p>}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <p className="text-xs">
        Signed up with Google, or forgot it?{" "}
        <Link href="/reset" className="underline">Set one by email</Link>
      </p>
    </form>
  );
}
