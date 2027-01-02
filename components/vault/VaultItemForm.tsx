"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/vault/styles";
import { vaultFileProblem, VaultFileError, type FileChange } from "@/features/vault/items";
import { VAULT_MAX_FIELDS, vaultPayloadSchema, type VaultPayload } from "@/features/vault/payload";

type Props = {
  initial?: VaultPayload;
  onSave: (payload: VaultPayload, file: FileChange) => Promise<void>;
  onCancel: () => void;
};

const emptyField = () => ({ label: "", value: "", kind: "text" as const });

export function VaultItemForm({ initial, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState<VaultPayload>(
    () => initial ?? { label: "", notes: "", fields: [emptyField()] },
  );
  const [change, setChange] = useState<FileChange>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const setField = (index: number, change: Partial<VaultPayload["fields"][number]>) =>
    setDraft((d) => ({ ...d, fields: d.fields.map((f, i) => (i === index ? { ...f, ...change } : f)) }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = vaultPayloadSchema.safeParse(draft);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setBusy(true);
    setError("");
    try {
      await onSave(parsed.data, change);
    } catch (problem) {
      setError(
        problem instanceof VaultFileError ? problem.message : "Could not save. Your text is still here; please try again.",
      );
      setBusy(false);
    }
  };

  return (
    <form method="post" onSubmit={submit} className="space-y-3" aria-busy={busy} autoComplete="off">
      <h2 className="font-semibold">{initial ? "Edit item" : "New item"}</h2>
      <label className="block text-sm">
        Title
        <input className={inputClass} value={draft.label} maxLength={120} spellCheck={false}
          onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
      </label>

      {draft.fields.map((field, index) => (
        <fieldset key={index} className="space-y-2 rounded-xl border border-[#3A4656] p-3">
          <legend className="px-1 text-xs text-[#B7B2A6]">Field {index + 1}</legend>
          <input className={inputClass} aria-label={`Field ${index + 1} name`} placeholder="Name, e.g. CNIC number"
            value={field.label} maxLength={60} spellCheck={false} onChange={(e) => setField(index, { label: e.target.value })} />
          <textarea className={`${inputClass} py-2`} aria-label={`Field ${index + 1} value`} placeholder="Value"
            rows={2} value={field.value} maxLength={2000} spellCheck={false}
            onChange={(e) => setField(index, { value: e.target.value })} />
          <div className="flex items-center justify-between gap-2">
            <select className={`${inputClass} w-28`} aria-label={`Field ${index + 1} type`} value={field.kind}
              onChange={(e) => setField(index, { kind: e.target.value === "link" ? "link" : "text" })}>
              <option value="text">Text</option>
              <option value="link">Link</option>
            </select>
            <Button type="button" variant="ghost" size="sm"
              onClick={() => setDraft({ ...draft, fields: draft.fields.filter((_, i) => i !== index) })}>
              Remove field {index + 1}
            </Button>
          </div>
        </fieldset>
      ))}

      <Button type="button" variant="secondary" size="sm" disabled={draft.fields.length >= VAULT_MAX_FIELDS}
        onClick={() => setDraft({ ...draft, fields: [...draft.fields, emptyField()] })}>
        Add field
      </Button>

      <label className="block text-sm">
        Notes
        <textarea className={`${inputClass} py-2`} rows={3} value={draft.notes} maxLength={5000} spellCheck={false}
          onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
      </label>

      <div className="space-y-2 rounded-xl border border-[#3A4656] p-3">
        <label className="block text-sm">
          Attachment (PDF or image, up to 5 MB)
          <input type="file" className="mt-1 block w-full text-xs" accept=".pdf,.png,.jpg,.jpeg,.webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              const problem = file ? vaultFileProblem(file) : null;
              if (problem) e.target.value = "";
              setError(problem ?? "");
              setChange(problem ? undefined : file);
            }} />
        </label>
        {initial?.file && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={change === "remove"} disabled={change instanceof File}
              onChange={(e) => setChange(e.target.checked ? "remove" : undefined)} />
            Remove the current attachment ({initial.file.name})
          </label>
        )}
        {initial?.file && change instanceof File && <p className="text-xs">It replaces the current attachment.</p>}
      </div>

      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{busy ? "Encrypting…" : "Save item"}</Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
