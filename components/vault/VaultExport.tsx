"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { downloadJson, vaultExport } from "@/features/account/export";
import type { VaultItem } from "@/features/vault/items";

/** Only rendered while unlocked: it uses the items already decrypted in memory. */
export function VaultExport({ items, unreadable }: { items: VaultItem[]; unreadable: number }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(true)}>
        Export vault
      </Button>
    );
  }
  return (
    <div role="alert" className="space-y-2 rounded-xl border border-red-400/50 p-3">
      <p className="text-sm">
        The file is <strong>not encrypted</strong>: anyone who opens it can read everything. Attachments
        are listed by name only.{unreadable > 0 && ` ${unreadable} damaged item(s) are left out.`}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="danger" size="sm"
          onClick={() => {
            downloadJson("deskside-vault-unencrypted.json", vaultExport(items));
            setConfirming(false);
          }}>
          Download unencrypted file
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>
      </div>
    </div>
  );
}
