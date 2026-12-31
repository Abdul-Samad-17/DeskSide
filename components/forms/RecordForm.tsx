"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Check, Edit3, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CopyField } from "@/components/ui/CopyField";
import {
  createRecordAction,
  deleteRecordAction,
  listRecordsAction,
  updateRecordAction,
} from "@/features/records/actions";
import {
  profileRecordSchema,
  RECORD_DATA_SIZE_MESSAGE,
  RECORD_TITLE_MAX_LENGTH,
  withinRecordDataLimit,
  type CustomField,
} from "@/features/records/schemas";
import type { InvalidRecord, RecordType, StoredRecord } from "@/features/records/repository";

type Field = { key: string; label: string; kind?: "list" | "url" | "multiline" | "urlOrHandle" };

const fields: Record<RecordType, Field[]> = {
  personal: [
    { key: "full_name", label: "Full name" },
    { key: "emails", label: "Emails", kind: "list" },
    { key: "phone_numbers", label: "Phone numbers", kind: "list" },
    { key: "address", label: "Address" },
  ],
  professional: [
    { key: "linkedin_url", label: "LinkedIn URL", kind: "url" },
    { key: "github_url", label: "GitHub URL", kind: "url" },
    { key: "portfolio_url", label: "Portfolio URL", kind: "url" },
  ],
  gaming: [
    { key: "game_name", label: "Game name" },
    { key: "character_id", label: "Character ID" },
    { key: "in_game_name", label: "In-game name" },
    { key: "server_region", label: "Server or region" },
    { key: "notes", label: "Notes", kind: "multiline" },
  ],
  social: [
    { key: "platform", label: "Platform" },
    { key: "url_or_handle", label: "URL or handle", kind: "urlOrHandle" },
  ],
};

const inputClass = "w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50 disabled:opacity-60";

type EditableCustomField = CustomField & { key: number };
type Editor = { id?: string; title: string; values: Record<string, string>; custom: EditableCustomField[] };
type FieldToRemove = { recordId: string; label: string } & (
  | { fieldKey: string; valueIndex?: number; customIndex?: never }
  | { customIndex: number; fieldKey?: never; valueIndex?: never }
);

function editRecord(record: StoredRecord, nextKey: () => number): Editor {
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(record.data)) {
    if (key === "custom") continue;
    values[key] = Array.isArray(value) ? value.join(", ") : value;
  }
  return {
    id: record.id, title: record.title, values,
    custom: record.data.custom.map((field) => ({ ...field, key: nextKey() })),
  };
}

export function RecordForm({ type, label }: { type: RecordType; label: string }) {
  const nextCustomKey = useRef(0);
  const addedFieldRef = useRef<number | null>(null);
  const [records, setRecords] = useState<StoredRecord[]>([]);
  const [invalid, setInvalid] = useState<InvalidRecord[]>([]);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [fieldToRemove, setFieldToRemove] = useState<FieldToRemove | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const customCount = editor?.custom.length;

  useEffect(() => {
    if (addedFieldRef.current === null) return;
    const input = document.getElementById(`${type}-custom-${addedFieldRef.current}-label`);
    input?.focus();
    addedFieldRef.current = null;
  }, [customCount, type]);

  const load = useCallback(async (active: () => boolean = () => true) => {
    try {
      const result = await listRecordsAction(type);
      if (!active()) return;
      if (!result.ok) {
        setLoadFailed(true);
        setError("Could not load records. Please try again.");
        return;
      }
      setLoadFailed(false);
      setRecords(result.value.records);
      setInvalid(result.value.invalid);
    } catch {
      if (active()) {
        setLoadFailed(true);
        setError("Could not load records. Please try again.");
      }
    } finally {
      if (active()) setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    let active = true;
    startTransition(async () => { await load(() => active); });
    return () => { active = false; };
  }, [load]);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || pending) return;
    const data: Record<string, string | string[] | CustomField[]> = {};
    for (const field of fields[type]) {
      const value = (editor.values[field.key] ?? "").trim();
      data[field.key] = field.kind === "list"
        ? value.split(",").map((item) => item.trim()).filter(Boolean)
        : value;
    }
    data.custom = editor.custom.map(({ label: fieldLabel, value, kind }) => ({ label: fieldLabel, value, kind }));
    if (!withinRecordDataLimit(data)) {
      setError(RECORD_DATA_SIZE_MESSAGE);
      return;
    }
    const parsed = profileRecordSchema.safeParse({ type, title: editor.title.trim(), data });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the record fields and try again.");
      return;
    }
    setError("");
    startTransition(async () => {
      try {
        const result = editor.id
          ? await updateRecordAction(editor.id, parsed.data)
          : await createRecordAction(parsed.data);
        if (!result.ok) {
          setError("Could not save this record. Check the fields and try again.");
          return;
        }
        setEditor(null);
        await load();
      } catch {
        setError("Could not save this record. Please try again.");
      }
    });
  };

  const remove = () => {
    if (!deleteId || pending) return;
    setError("");
    startTransition(async () => {
      try {
        const result = await deleteRecordAction(deleteId);
        if (!result.ok) {
          setError("Could not delete this record. Please try again.");
          return;
        }
        setDeleteId(null);
        setEditor(null);
        await load();
      } catch {
        setError("Could not delete this record. Please try again.");
      }
    });
  };

  const removeField = () => {
    if (!fieldToRemove || pending) return;
    const record = records.find((item) => item.id === fieldToRemove.recordId);
    if (!record) return;
    const data: Record<string, unknown> = { ...record.data };
    if (fieldToRemove.customIndex !== undefined) {
      data.custom = record.data.custom.filter((_, index) => index !== fieldToRemove.customIndex);
    } else {
      const field = fields[record.type].find((item) => item.key === fieldToRemove.fieldKey);
      if (!field) return;
      if (field.kind === "list" && fieldToRemove.valueIndex !== undefined) {
        const value = data[field.key];
        if (!Array.isArray(value)) return;
        const indexToRemove = fieldToRemove.valueIndex;
        data[field.key] = value.filter((_, index) => index !== indexToRemove);
      } else {
        data[field.key] = field.kind === "list" ? [] : "";
      }
    }
    setError("");
    startTransition(async () => {
      try {
        const result = await updateRecordAction(record.id, { type: record.type, title: record.title, data });
        if (!result.ok) {
          setError("Could not remove this field. Please try again.");
          return;
        }
        setFieldToRemove(null);
        await load();
      } catch {
        setError("Could not remove this field. Please try again.");
      }
    });
  };

  const renderField = (key: string, target: FieldToRemove, props: Parameters<typeof CopyField>[0]) => {
    const confirming = fieldToRemove?.recordId === target.recordId
      && fieldToRemove.fieldKey === target.fieldKey
      && fieldToRemove.valueIndex === target.valueIndex
      && fieldToRemove.customIndex === target.customIndex;
    return <div key={key} className="space-y-2">
      <CopyField {...props} onRemove={pending || editor ? undefined : () => {
        setError(""); setDeleteId(null); setFieldToRemove(target);
      }} />
      {confirming && <div className="space-y-2 rounded-xl border border-red-800/60 bg-red-950/30 p-3">
        <p className="text-sm text-red-200">Remove {target.label} from this record? Other fields will be kept.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="danger" size="sm" disabled={pending} onClick={removeField}>Confirm remove field</Button>
          <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => { setFieldToRemove(null); setError(""); }}>Cancel</Button>
        </div>
      </div>}
    </div>;
  };

  return (
    <section className="space-y-4" aria-label={`${label} records`} aria-busy={loading || pending}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider">{label} records</h2>
        {!editor && <Button type="button" size="sm" disabled={loading || pending} onClick={() => {
          setError(""); setDeleteId(null); setFieldToRemove(null); setEditor({ title: "", values: {}, custom: [] });
        }}><Plus className="w-4 h-4 mr-1" aria-hidden="true" /> Add</Button>}
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-800/60 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}
      {loading ? <p role="status" className="flex items-center gap-2 text-sm text-[#B7B2A6]"><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Loading records…</p> : null}
      {!loading && loadFailed && (
        <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => {
          setError(""); setLoading(true); startTransition(async () => { await load(); });
        }}>Retry loading</Button>
      )}

      {editor && <form onSubmit={save} className="space-y-3 rounded-xl border border-[#3A4656] bg-[#0F1A28] p-4">
        <h3 className="text-sm font-semibold text-[#3FD1E0]">{editor.id ? "Edit" : "Add"} {label} record</h3>
        <div>
          <label htmlFor={`${type}-title`} className="block text-xs font-semibold text-[#B7B2A6] mb-1">Title</label>
          <input id={`${type}-title`} className={inputClass} value={editor.title} maxLength={RECORD_TITLE_MAX_LENGTH} required disabled={pending}
            onChange={(event) => setEditor({ ...editor, title: event.target.value })} />
        </div>
        {fields[type].map((field) => {
          const id = `${type}-${field.key}`;
          const props = {
            id, className: inputClass, value: editor.values[field.key] ?? "", disabled: pending,
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
              setEditor({ ...editor, values: { ...editor.values, [field.key]: event.target.value } }),
          };
          return <div key={field.key}>
            <label htmlFor={id} className="block text-xs font-semibold text-[#B7B2A6] mb-1">
              {field.label}{field.kind === "list" ? " (comma separated)" : ""}
            </label>
            {field.kind === "multiline" ? <textarea {...props} rows={3} /> : <input {...props} type={field.kind === "url" ? "url" : "text"} />}
            {editor.values[field.key] && (
              <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => setEditor({
                ...editor, values: { ...editor.values, [field.key]: "" },
              })}>Clear {field.label}</Button>
            )}
          </div>;
        })}
        <div className="space-y-3 border-t border-[#3A4656] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-[#B7B2A6]">Custom fields ({editor.custom.length}/50)</h4>
            <Button type="button" variant="secondary" size="sm" disabled={pending || editor.custom.length >= 50} onClick={() => {
              const key = nextCustomKey.current++;
              addedFieldRef.current = key;
              setEditor({ ...editor, custom: [...editor.custom, { key, label: "", value: "", kind: "text" }] });
            }}><Plus className="w-4 h-4 mr-1" aria-hidden="true" /> Add field</Button>
          </div>
          {editor.custom.map((field, index) => {
            const prefix = `${type}-custom-${field.key}`;
            const update = (changes: Partial<CustomField>) => setEditor({
              ...editor,
              custom: editor.custom.map((item) => item.key === field.key ? { ...item, ...changes } : item),
            });
            return <fieldset key={field.key} className="min-w-0 space-y-2 rounded-xl border border-[#3A4656] p-3">
              <legend className="px-1 text-xs text-[#B7B2A6]">Custom field {index + 1}</legend>
              <label htmlFor={`${prefix}-label`} className="block text-xs text-[#B7B2A6]">Label</label>
              <input id={`${prefix}-label`} className={inputClass} value={field.label} maxLength={60} required disabled={pending}
                onChange={(event) => update({ label: event.target.value })} />
              <label htmlFor={`${prefix}-kind`} className="block text-xs text-[#B7B2A6]">Kind</label>
              <select id={`${prefix}-kind`} className={inputClass} value={field.kind} disabled={pending}
                onChange={(event) => update({ kind: event.target.value === "link" ? "link" : "text" })}>
                <option value="text">Text</option><option value="link">Link</option>
              </select>
              <label htmlFor={`${prefix}-value`} className="block text-xs text-[#B7B2A6]">Value</label>
              {field.kind === "link" ? (
                <input id={`${prefix}-value`} className={inputClass} type="url" value={field.value} maxLength={2000} required disabled={pending}
                  onChange={(event) => update({ value: event.target.value })} />
              ) : (
                <textarea id={`${prefix}-value`} className={inputClass} value={field.value} maxLength={2000} rows={2} disabled={pending}
                  onChange={(event) => update({ value: event.target.value })} />
              )}
              <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => setEditor({
                ...editor, custom: editor.custom.filter((item) => item.key !== field.key),
              })}><Trash2 className="w-4 h-4 mr-1" aria-hidden="true" /> Remove field</Button>
            </fieldset>;
          })}
        </div>
        <div className="flex gap-2 border-t border-[#3A4656] pt-3">
          <Button type="submit" disabled={pending}><Check className="w-4 h-4 mr-1" aria-hidden="true" /> Save</Button>
          <Button type="button" variant="secondary" disabled={pending} onClick={() => { setEditor(null); setError(""); }}>Cancel</Button>
        </div>
      </form>}

      {!loading && !error && !editor && !records.length && !invalid.length && (
        <p className="text-sm text-[#B7B2A6]">No {label.toLowerCase()} records yet. Add one to get started.</p>
      )}

      {records.map((record) => <article key={record.id} className="space-y-3 rounded-xl border border-[#3A4656] bg-[#1B2A3D]/60 p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="min-w-0 break-words text-sm font-semibold text-[#EDEAE2]">{record.title}</h3>
          <div className="flex gap-1">
            <Button type="button" variant="ghost" size="sm" disabled={pending || !!editor} onClick={() => {
              setError(""); setDeleteId(null); setFieldToRemove(null); setEditor(editRecord(record, () => nextCustomKey.current++));
            }}><Edit3 className="w-4 h-4 mr-1" aria-hidden="true" /> Edit</Button>
            <Button type="button" variant="ghost" size="sm" disabled={pending || !!editor} onClick={() => {
              setError(""); setEditor(null); setFieldToRemove(null); setDeleteId(record.id);
            }}><Trash2 className="w-4 h-4 mr-1" aria-hidden="true" /> Delete record</Button>
          </div>
        </div>
        {fields[type].map((field) => {
          const value = Object.entries(record.data).find(([key]) => key === field.key)?.[1];
          if (field.kind === "list" && Array.isArray(value)) {
            const items: unknown[] = value;
            return items.map((item, index) => typeof item === "string" && item &&
              renderField(`${field.key}-${index}`, {
                recordId: record.id, fieldKey: field.key, valueIndex: index, label: `${field.label} ${index + 1}`,
              }, { label: `${field.label} ${index + 1}`, value: item }));
          }
          const display = typeof value === "string" ? value : "";
          if (!display) return null;
          return renderField(field.key, { recordId: record.id, fieldKey: field.key, label: field.label }, {
            label: field.label, value: display,
            linkUrl: field.kind === "url" || field.kind === "urlOrHandle" ? display : undefined,
          });
        })}
        {record.data.custom.map((field, index) => renderField(`custom-${index}`, {
          recordId: record.id, customIndex: index, label: field.label,
        }, { label: field.label, value: field.value, linkUrl: field.kind === "link" ? field.value : undefined }))}
      </article>)}

      {invalid.map((record) => <div key={record.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#3A4656] p-3">
        <p className="text-sm text-[#B7B2A6]">This record cannot be displayed.</p>
        <Button type="button" variant="ghost" size="sm" disabled={pending || !!editor} onClick={() => {
          setError(""); setEditor(null); setFieldToRemove(null); setDeleteId(record.id);
        }}>Delete</Button>
      </div>)}

      {deleteId && <div className="space-y-3 rounded-xl border border-red-800/60 bg-red-950/30 p-3">
        <p className="text-sm text-red-200">Delete the entire record and all its fields? This cannot be undone.</p>
        <div className="flex gap-2">
          <Button type="button" variant="danger" disabled={pending} onClick={remove}>Confirm delete</Button>
          <Button type="button" variant="secondary" disabled={pending} onClick={() => { setDeleteId(null); setError(""); }}>Cancel</Button>
        </div>
      </div>}
      {pending && <p role="status" className="text-xs text-[#B7B2A6]">Working…</p>}
    </section>
  );
}
