"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { downloadJson, profileExport } from "@/features/account/export";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function ProfileExport({ userId }: { userId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      downloadJson("deskside-profile.json", await profileExport(getSupabaseBrowserClient(), userId));
    } catch {
      setError("Could not export your data. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h2 className="font-semibold">Your data</h2>
      <p className="text-sm">
        A JSON file of your profile, records and file list. It does not include the files themselves or
        your vault (export that from inside the unlocked vault).
      </p>
      <Button type="button" variant="secondary" size="sm" onClick={run} disabled={busy}>
        Export profile data
      </Button>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    </>
  );
}
