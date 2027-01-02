"use client";

import { useState } from "react";
import { Copy, Eye, EyeOff, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { VaultAttachment } from "@/components/vault/VaultAttachment";
import { copySecret } from "@/features/vault/clipboard";
import type { VaultItem } from "@/features/vault/items";

type Props = {
  item: VaultItem;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onDeleteField: (index: number) => Promise<void>;
  openFile: () => Promise<Uint8Array<ArrayBuffer>>;
};

const iconButton =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-white/10 active:scale-95";

export function VaultItemCard({ item, onEdit, onDelete, onDeleteField, openFile }: Props) {
  const { label, fields, notes, file } = item.payload;
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<number | "item" | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const toggle = (name: string) =>
    setShown((s) => {
      const next = new Set(s);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  const copy = async (value: string, name: string) => {
    try {
      await copySecret(value);
      setMessage(`Copied ${name}. The clipboard is cleared in 30 seconds.`);
    } catch {
      setMessage("Copying failed. Show the value and copy it yourself.");
    }
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setShown(new Set()); // field positions may have changed
      setConfirm(null);
    } catch {
      setMessage("That did not work. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const row = (name: string, key: string, value: string, link: boolean, index?: number) => (
    <div key={key} className="rounded-xl bg-[#0F1A28] p-2">
      <p className="text-xs text-[#B7B2A6]">{name}</p>
      <div className="flex items-center gap-1">
        <p className="min-w-0 flex-1 whitespace-pre-wrap break-all text-sm">
          {!shown.has(key) ? "••••••••" : link ? (
            <a href={value} target="_blank" rel="noopener noreferrer" className="text-[#F2B84B] underline">{value}</a>
          ) : value}
        </p>
        <button type="button" className={iconButton} aria-label={`${shown.has(key) ? "Hide" : "Show"} ${name}`}
          onClick={() => toggle(key)}>
          {shown.has(key) ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
        <button type="button" className={iconButton} aria-label={`Copy ${name}`} onClick={() => copy(value, name)}>
          <Copy className="h-4 w-4" aria-hidden="true" />
        </button>
        {index !== undefined && (
          <button type="button" className={iconButton} aria-label={`Delete field ${name}`} disabled={busy}
            onClick={() => setConfirm(index)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <article className="space-y-2 rounded-xl border border-[#3A4656] p-3">
      <h3 className="break-all font-semibold">{label}</h3>
      {/* Links are only rendered for http and https, which the payload schema enforces. */}
      {fields.map((f, i) => row(f.label, `field-${i}`, f.value, f.kind === "link", i))}
      {notes && row("Notes", "notes", notes, false)}
      {file && <VaultAttachment file={file} open={openFile} />}
      {message && <p role="status" className="text-xs text-[#B7B2A6]">{message}</p>}
      {confirm === null ? (
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onEdit}>Edit</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirm("item")}>Delete item</Button>
        </div>
      ) : (
        <div role="alert" className="space-y-2">
          <p className="text-sm">
            {confirm === "item" ? `Delete "${label}" and all its fields?` : `Delete the field "${fields[confirm]?.label}"?`}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="danger" size="sm" disabled={busy}
              onClick={() => run(confirm === "item" ? onDelete : () => onDeleteField(confirm))}>
              Confirm delete
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setConfirm(null)}>Keep</Button>
          </div>
        </div>
      )}
    </article>
  );
}
