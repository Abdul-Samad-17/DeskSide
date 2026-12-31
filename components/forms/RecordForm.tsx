"use client";

import { useCallback, useEffect, useState, useTransition, type FormEvent } from "react";
import { Check, Edit3, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CopyField } from "@/components/ui/CopyField";
import {
  createRecordAction,
  deleteRecordAction,
  listRecordsAction,
  updateRecordAction,
} from "@/features/records/actions";
import { profileRecordSchema, RECORD_TITLE_MAX_LENGTH } from "@/features/records/schemas";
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

type Editor = { id?: string; title: string; values: Record<string, string> };

function editRecord(record: StoredRecord): Editor {
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(record.data)) {
    values[key] = Array.isArray(value) ? value.join(", ") : value;
  }
  return { id: record.id, title: record.title, values };
}

export function RecordForm({ type, label }: { type: RecordType; label: string }) {
  const [records, setRecords] = useState<StoredRecord[]>([]);
  const [invalid, setInvalid] = useState<InvalidRecord[]>([]);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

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
    const data: Record<string, string | string[]> = {};
    for (const field of fields[type]) {
      const value = (editor.values[field.key] ?? "").trim();
      data[field.key] = field.kind === "list"
        ? value.split(",").map((item) => item.trim()).filter(Boolean)
        : value;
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

  return (
    <section className="space-y-4" aria-label={`${label} records`} aria-busy={loading || pending}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider">{label} records</h2>
        {!editor && <Button type="button" size="sm" disabled={loading || pending} onClick={() => {
          setError(""); setDeleteId(null); setEditor({ title: "", values: {} });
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
          </div>;
        })}
        <div className="flex gap-2">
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
            <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => {
              setError(""); setDeleteId(null); setEditor(editRecord(record));
            }}><Edit3 className="w-4 h-4 mr-1" aria-hidden="true" /> Edit</Button>
            <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => {
              setError(""); setEditor(null); setDeleteId(record.id);
            }}><Trash2 className="w-4 h-4 mr-1" aria-hidden="true" /> Delete</Button>
          </div>
        </div>
        {fields[type].map((field) => {
          const value = Object.entries(record.data).find(([key]) => key === field.key)?.[1];
          const display = Array.isArray(value) ? value.join(", ") : value ?? "";
          return <CopyField key={field.key} label={field.label} value={display}
            linkUrl={field.kind === "url" || field.kind === "urlOrHandle" ? display : undefined} />;
        })}
      </article>)}

      {invalid.map((record) => <div key={record.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#3A4656] p-3">
        <p className="text-sm text-[#B7B2A6]">This record cannot be displayed.</p>
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => {
          setError(""); setEditor(null); setDeleteId(record.id);
        }}>Delete</Button>
      </div>)}

      {deleteId && <div className="space-y-3 rounded-xl border border-red-800/60 bg-red-950/30 p-3">
        <p className="text-sm text-red-200">Delete this record? This cannot be undone.</p>
        <div className="flex gap-2">
          <Button type="button" variant="danger" disabled={pending} onClick={remove}>Confirm delete</Button>
          <Button type="button" variant="secondary" disabled={pending} onClick={() => { setDeleteId(null); setError(""); }}>Cancel</Button>
        </div>
      </div>}
      {pending && <p role="status" className="text-xs text-[#B7B2A6]">Working…</p>}
    </section>
  );
}
