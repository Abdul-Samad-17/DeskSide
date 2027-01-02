"use client";

/* eslint-disable @next/next/no-img-element -- a private file shown from a blob URL */
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/vault/styles";
import { downloadAvatar, loadProfile, replaceAvatar, saveDisplayName } from "@/features/account/profile";
import { DISPLAY_NAME_MAX } from "@/features/account/rules";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function ProfileSettings({ userId }: { userId: string }) {
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    loadProfile(getSupabaseBrowserClient(), userId)
      .then((profile) => {
        if (!active) return;
        setName(profile.displayName);
        setAvatarPath(profile.avatarPath);
        setLoaded(true);
      })
      .catch(() => active && setError("Could not load your settings. Reload the page."));
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!avatarPath) return;
    let url = "";
    let active = true;
    downloadAvatar(getSupabaseBrowserClient(), avatarPath)
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setAvatarUrl(url);
      })
      .catch(() => active && setError("Could not load your photo."));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [avatarPath]);

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      setNotice(await action());
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  const saveName = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await saveDisplayName(getSupabaseBrowserClient(), userId, name);
      return "Name saved.";
    });
  };

  return (
    <>
      <h2 className="font-semibold">Profile</h2>
      <form method="post" onSubmit={saveName} className="space-y-2">
        <label htmlFor="display-name" className="block text-sm">Display name</label>
        <input id="display-name" className={inputClass} value={name} maxLength={DISPLAY_NAME_MAX}
          onChange={(e) => setName(e.target.value)} disabled={!loaded || busy} autoComplete="name" />
        <Button type="submit" size="sm" disabled={!loaded || busy}>Save name</Button>
      </form>
      {avatarUrl && <img src={avatarUrl} alt="Your avatar" className="h-24 w-24 rounded-full object-cover" />}
      <label className="block text-sm">
        Avatar (PNG, JPEG or WebP, up to 5 MB)
        <input type="file" className="mt-1 block w-full text-xs" accept=".png,.jpg,.jpeg,.webp"
          disabled={!loaded || busy}
          onChange={(e) => {
            const input = e.target;
            const file = input.files?.[0];
            if (!file) return;
            void run(async () => {
              setAvatarPath(await replaceAvatar(getSupabaseBrowserClient(), userId, file, avatarPath));
              input.value = "";
              return "Avatar saved.";
            });
          }} />
      </label>
      {notice && <p role="status" className="text-sm">{notice}</p>}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    </>
  );
}
