"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { VaultExport } from "@/components/vault/VaultExport";
import { VaultItemCard } from "@/components/vault/VaultItemCard";
import { VaultItemForm } from "@/components/vault/VaultItemForm";
import { clearCopiedSecret } from "@/features/vault/clipboard";
import { deleteItem, listItems, openAttachment, saveItem, type FileChange, type VaultItem } from "@/features/vault/items";
import type { VaultPayload } from "@/features/vault/payload";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = { userId: string; vaultKey: CryptoKey };

// Decrypted items live only in this component's state, which is dropped when the vault locks.
export function VaultItems({ userId, vaultKey }: Props) {
  const [items, setItems] = useState<VaultItem[] | null>(null);
  const [unreadable, setUnreadable] = useState<string[]>([]);
  const [editing, setEditing] = useState<VaultItem | "new" | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    listItems(getSupabaseBrowserClient(), vaultKey, userId)
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setUnreadable(result.unreadable);
        setError("");
      })
      .catch(() => active && setError("Could not load your items."));
    return () => {
      active = false;
    };
  }, [vaultKey, userId, attempt]);

  useEffect(() => clearCopiedSecret, []);

  const replace = (saved: VaultItem) =>
    setItems((list) =>
      list?.some((i) => i.id === saved.id) ? list.map((i) => (i.id === saved.id ? saved : i)) : [...(list ?? []), saved],
    );

  const save = async (payload: VaultPayload, id?: string, file?: FileChange) => {
    replace(await saveItem(getSupabaseBrowserClient(), vaultKey, userId, payload, id, file));
  };

  const remove = async (id: string) => {
    await deleteItem(getSupabaseBrowserClient(), id);
    setItems((list) => list?.filter((i) => i.id !== id) ?? null);
    setUnreadable((list) => list.filter((i) => i !== id));
  };

  if (error) {
    return (
      <div className="space-y-2">
        <p role="alert" className="text-sm">{error}</p>
        <Button type="button" variant="secondary" size="sm" onClick={() => { setError(""); setAttempt((n) => n + 1); }}>
          Try again
        </Button>
      </div>
    );
  }
  if (!items) return <p role="status" className="text-sm">Decrypting…</p>;

  if (editing) {
    return (
      <VaultItemForm
        initial={editing === "new" ? undefined : editing.payload}
        onSave={async (payload, file) => {
          await save(payload, editing === "new" ? undefined : editing.id, file);
          setEditing(null);
        }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="space-y-3">
      <Button type="button" onClick={() => setEditing("new")}>Add item</Button>
      {!items.length && !unreadable.length && <p className="text-sm text-[#B7B2A6]">Nothing in your vault yet.</p>}
      {items.length > 0 && <VaultExport items={items} unreadable={unreadable.length} />}
      {items.map((item) => (
        <VaultItemCard
          key={item.id}
          item={item}
          onEdit={() => setEditing(item)}
          openFile={() => openAttachment(getSupabaseBrowserClient(), vaultKey, userId, item.id)}
          onDelete={() => remove(item.id)}
          onDeleteField={(index) =>
            save({ ...item.payload, fields: item.payload.fields.filter((_, i) => i !== index) }, item.id)
          }
        />
      ))}
      {unreadable.map((id) => (
        <div key={id} className="space-y-2 rounded-xl border border-red-400/50 p-3">
          <p className="text-sm">One item could not be opened. It may be damaged.</p>
          <Button type="button" variant="danger" size="sm" onClick={() => remove(id).catch(() => setError("Could not delete the item."))}>
            Delete it
          </Button>
        </div>
      ))}
    </div>
  );
}
