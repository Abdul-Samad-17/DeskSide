"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { VaultItems } from "@/components/vault/VaultItems";
import { VaultNewPassword } from "@/components/vault/VaultNewPassword";
import { VaultSetup } from "@/components/vault/VaultSetup";
import { VaultUnlock } from "@/components/vault/VaultUnlock";
import { VaultWipe } from "@/components/vault/VaultWipe";
import { useVaultAutoLock } from "@/components/vault/useVaultAutoLock";
import type { Keyring } from "@/features/vault/crypto";
import { loadKeyring } from "@/features/vault/keyring";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type Status =
  | { name: "loading" }
  | { name: "error" }
  | { name: "insecure" }
  | { name: "setup" }
  | { name: "locked"; keyring: Keyring }
  | { name: "unlocked"; keyring: Keyring; key: CryptoKey };

export function VaultShell({ userId }: { userId: string }) {
  const [status, setStatus] = useState<Status>({ name: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [panel, setPanel] = useState<"change" | "recover" | "wipe" | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      // Browsers only allow WebCrypto on https and localhost.
      if (!window.isSecureContext || !crypto.subtle) return { name: "insecure" } as const;
      try {
        const keyring = await loadKeyring(getSupabaseBrowserClient());
        return keyring ? ({ name: "locked", keyring } as const) : ({ name: "setup" } as const);
      } catch {
        return { name: "error" } as const;
      }
    })().then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  // Dropping the only reference to the key is what locks the vault.
  const lock = useCallback(() => {
    setPanel(null);
    setStatus((s) => (s.name === "unlocked" ? { name: "locked", keyring: s.keyring } : s));
  }, []);
  useVaultAutoLock(status.name === "unlocked", userId, lock);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0F1A28] p-4 text-[#EDEAE2]">
      <section className="w-full max-w-md space-y-4 rounded-2xl border border-[#3A4656] bg-[#1B2A3D] p-5">
        <h1 className="text-lg font-bold">Private vault</h1>
        {status.name === "loading" && <p role="status" className="text-sm">Loading…</p>}
        {status.name === "error" && (
          <div className="space-y-3">
            <p role="alert" className="text-sm">Could not load your vault.</p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setStatus({ name: "loading" });
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </Button>
          </div>
        )}
        {status.name === "insecure" && (
          <p role="alert" className="text-sm">
            The vault needs a secure connection. Open DeskSide over https, or on localhost.
          </p>
        )}
        {status.name === "setup" && (
          <VaultSetup
            userId={userId}
            onReady={(keyring, key) => setStatus({ name: "unlocked", keyring, key })}
            onExists={() => {
              setStatus({ name: "loading" });
              setAttempt((n) => n + 1);
            }}
          />
        )}
        {status.name === "locked" && panel === "recover" && (
          <VaultNewPassword mode="recover" userId={userId} keyring={status.keyring} onCancel={() => setPanel(null)}
            onDone={(keyring, key) => {
              setPanel(null);
              setStatus({ name: "unlocked", keyring, key });
            }} />
        )}
        {status.name === "locked" && panel === "wipe" && (
          <VaultWipe userId={userId} onCancel={() => setPanel(null)}
            onWiped={() => {
              setPanel(null);
              setStatus({ name: "setup" });
            }} />
        )}
        {status.name === "locked" && panel === null && (
          <VaultUnlock
            userId={userId}
            keyring={status.keyring}
            onUnlock={(key) => setStatus({ name: "unlocked", keyring: status.keyring, key })}
            onRecover={() => setPanel("recover")}
            onWipe={() => setPanel("wipe")}
          />
        )}
        {status.name === "unlocked" && (
          <div className="space-y-3">
            <p role="status" className="text-sm">Your vault is unlocked.</p>
            <p className="text-xs text-[#B7B2A6]">It locks after 10 minutes without activity.</p>
            <Button type="button" variant="secondary" size="sm" onClick={lock}>Lock now</Button>
            {panel === "change" ? (
              <VaultNewPassword mode="change" userId={userId} keyring={status.keyring} onCancel={() => setPanel(null)}
                onDone={(keyring, key) => {
                  setPanel(null);
                  // Locking while the save was still running must keep the vault locked.
                  setStatus((s) =>
                    s.name === "unlocked" ? { name: "unlocked", keyring, key } : { name: "locked", keyring },
                  );
                }} />
            ) : (
              <>
                <Button type="button" variant="secondary" size="sm" onClick={() => setPanel("change")}>
                  Change vault password
                </Button>
                <VaultItems userId={userId} vaultKey={status.key} />
              </>
            )}
          </div>
        )}
      </section>
      <Link href="/desk" className="text-sm font-semibold text-[#F2B84B] underline">
        Back to desk
      </Link>
    </main>
  );
}
