"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";
import { DeleteAccount } from "@/components/account/DeleteAccount";
import { ProfileExport } from "@/components/account/ProfileExport";
import { ProfileSettings } from "@/components/account/ProfileSettings";
import { Button } from "@/components/ui/Button";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

const card = "space-y-3 rounded-2xl border border-[#3A4656] bg-[#1B2A3D] p-5";

export function SettingsShell({ userId }: { userId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const signOutEverywhere = async () => {
    setBusy(true);
    setError("");
    const { error: problem } = await getSupabaseBrowserClient().auth.signOut({ scope: "global" });
    if (!problem) return router.replace("/sign-in");
    setError("Sign out could not be completed. Please try again.");
    setBusy(false);
  };

  return (
    <main className="flex min-h-screen flex-col items-center gap-4 bg-[#0F1A28] p-4 text-[#EDEAE2]">
      <div className="w-full max-w-md space-y-4">
        <h1 className="text-lg font-bold">Settings</h1>
        <section className={card}><ProfileSettings userId={userId} /></section>
        <section className={card}><ChangePasswordForm /></section>
        <section className={card}><ProfileExport userId={userId} /></section>
        <section className={card}>
          <h2 className="font-semibold">Sessions</h2>
          <p className="text-sm">Ends your sign-in on every device, including this one.</p>
          <Button type="button" variant="danger" size="sm" onClick={signOutEverywhere} disabled={busy}>
            Sign out everywhere
          </Button>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        </section>
        <section className={card}><DeleteAccount /></section>
        <Link href="/desk" className="inline-block text-sm font-semibold text-[#F2B84B] underline">
          Back to desk
        </Link>
      </div>
    </main>
  );
}
