"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  FILE_URL_SECONDS,
  makeProfessionalFilePath,
  professionalFileKind,
  USER_FILES_LIMIT,
  validateProfessionalFile,
  type ProfessionalFileKind,
} from "@/features/files/professional-files";

type FileRow = { id: string; path: string; name: string; mime: string; size_bytes: number };
type SignedFile = { id: string; url: string };

export function ProfessionalFiles() {
  const [userId, setUserId] = useState("");
  const [files, setFiles] = useState<FileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const operation = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [deleteId, setDeleteId] = useState("");
  const [removedPaths, setRemovedPaths] = useState<Set<string>>(() => new Set());
  const [signed, setSigned] = useState<SignedFile | null>(null);
  const [, startTransition] = useTransition();

  const load = useCallback(async (active: () => boolean = () => true) => {
    try {
      const client = getSupabaseBrowserClient();
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError || !userData.user) throw new Error("Could not load account.");
      const { data, error: listError } = await client.from("files")
        .select("id,path,name,mime,size_bytes")
        .eq("owner_id", userData.user.id)
        .order("created_at", { ascending: true });
      if (listError) throw new Error("Could not load files.");
      if (!active()) return;
      setUserId(userData.user.id);
      setFiles(data ?? []);
      setLoadFailed(false);
    } catch {
      if (active()) setLoadFailed(true);
    } finally {
      if (active()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    startTransition(async () => { await load(() => active); });
    return () => { active = false; };
  }, [load]);

  useEffect(() => {
    if (!signed) return;
    const timer = window.setTimeout(() => setSigned(null), FILE_URL_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [signed]);

  const begin = () => {
    if (operation.current) return false;
    operation.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    return true;
  };
  const finish = () => {
    operation.current = false;
    setBusy(false);
  };

  const upload = async (kind: ProfessionalFileKind, file: File) => {
    if (!userId || loadFailed || !begin()) return;
    let uploadedPath = "";
    try {
      if (files.length >= USER_FILES_LIMIT) {
        setError("You have reached the 20-file limit. Delete a file before uploading another.");
        return;
      }
      const validation = validateProfessionalFile(kind, file);
      if (!validation.ok) {
        setError(validation.message);
        return;
      }
      const path = makeProfessionalFilePath(userId, kind, crypto.randomUUID(), validation.extension);
      const client = getSupabaseBrowserClient();
      const bucket = client.storage.from("user-files");
      const { error: uploadError } = await bucket.upload(path, file, { upsert: false, contentType: file.type });
      if (uploadError) {
        setError(/file count|too many files|20 files|file limit/i.test(uploadError.message)
          ? "You have reached the 20-file limit. Delete a file before uploading another."
          : "Could not upload this file. Please try again.");
        return;
      }
      uploadedPath = path;
      const name = Array.from(file.name).slice(0, 200).join("");
      const { error: saveError } = await client.from("files").insert({
        path, name, mime: file.type, size_bytes: file.size,
      });
      if (saveError) throw new Error("Could not save file information.");
      uploadedPath = "";
      setMessage("File uploaded.");
      await load();
    } catch {
      if (uploadedPath) {
        try {
          const { error: cleanupError } = await getSupabaseBrowserClient().storage.from("user-files").remove([uploadedPath]);
          if (cleanupError) throw new Error("Cleanup failed.");
          setError("Could not save the file information. The upload was removed. Please try again.");
        } catch {
          setError("Could not save the file information or remove the upload. Please contact support.");
        }
      } else {
        setError("Could not upload this file. Please try again.");
      }
    } finally {
      finish();
    }
  };

  const onFileChange = (kind: ProfessionalFileKind, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void upload(kind, file);
  };

  const view = async (file: FileRow) => {
    if (!userId || !professionalFileKind(file.path, userId) || !begin()) return;
    setSigned(null);
    try {
      const { data, error: signedError } = await getSupabaseBrowserClient().storage.from("user-files")
        .createSignedUrl(file.path, FILE_URL_SECONDS);
      if (signedError || !data?.signedUrl) throw new Error("Could not open file.");
      setSigned({ id: file.id, url: data.signedUrl });
    } catch {
      setError("Could not prepare this file for viewing. Please try again.");
    } finally {
      finish();
    }
  };

  const remove = async (file: FileRow) => {
    if (!userId || !professionalFileKind(file.path, userId) || !begin()) return;
    let storageRemoved = removedPaths.has(file.path);
    try {
      const client = getSupabaseBrowserClient();
      if (!storageRemoved) {
        const { error: removeError } = await client.storage.from("user-files").remove([file.path]);
        if (removeError) throw new Error("Could not remove file.");
        storageRemoved = true;
        setRemovedPaths((previous) => new Set(previous).add(file.path));
      }
      const { data, error: rowError } = await client.from("files").delete()
        .eq("id", file.id).eq("owner_id", userId).select("id").maybeSingle();
      if (rowError || !data) {
        setError("The file was removed, but its record could not be deleted. Please retry.");
        return;
      }
      setRemovedPaths((previous) => {
        const next = new Set(previous);
        next.delete(file.path);
        return next;
      });
      if (signed?.id === file.id) setSigned(null);
      setDeleteId("");
      setMessage("File deleted.");
      await load();
    } catch {
      setError(storageRemoved
        ? "The file was removed, but its record could not be deleted. Please retry."
        : "Could not delete this file. Please try again.");
    } finally {
      finish();
    }
  };

  const visibleFiles = files.filter((file) => professionalFileKind(file.path, userId));
  const atLimit = files.length >= USER_FILES_LIMIT;
  const inputClass = "block w-full text-sm text-[#EDEAE2] file:mr-2 file:min-h-[44px] file:rounded-xl file:border file:border-[#3A4656] file:bg-[#2B2B2E] file:px-3 file:text-[#EDEAE2] disabled:opacity-60";

  return (
    <section className="space-y-3 border-t border-[#3A4656] pt-4" aria-label="Professional files" aria-busy={loading || busy}>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-[#B7B2A6]">CV and photos</h2>
      {error && <p role="alert" className="rounded-xl border border-red-800/60 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}
      {message && <p role="status" className="text-sm text-[#5DCAA5]">{message}</p>}
      {loading && <p role="status" className="text-sm text-[#B7B2A6]">Loading files…</p>}
      {loadFailed && <div className="space-y-2">
        <p role="alert" className="text-sm text-red-200">Could not load files. Please try again.</p>
        <Button type="button" variant="secondary" onClick={() => { setLoading(true); void load(); }}>Retry loading</Button>
      </div>}
      {!loading && !loadFailed && <>
        {atLimit && <p role="status" className="text-sm text-[#F2B84B]">You have reached the 20-file limit. Delete a file before uploading another.</p>}
        <div className="space-y-3 rounded-xl border border-[#3A4656] bg-[#0F1A28] p-3">
          <div>
            <label htmlFor="professional-cv" className="mb-1 block text-xs font-semibold text-[#B7B2A6]">Upload CV (PDF, up to 5 MB)</label>
            <input id="professional-cv" type="file" accept=".pdf,application/pdf" className={inputClass}
              disabled={busy || atLimit} onChange={(event) => onFileChange("cv", event)} />
          </div>
          <div>
            <label htmlFor="professional-photo" className="mb-1 block text-xs font-semibold text-[#B7B2A6]">Upload photo (PNG, JPEG or WebP, up to 5 MB)</label>
            <input id="professional-photo" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className={inputClass}
              disabled={busy || atLimit} onChange={(event) => onFileChange("photo", event)} />
          </div>
        </div>
        {!visibleFiles.length && <p className="text-sm text-[#B7B2A6]">No CVs or photos yet.</p>}
        {visibleFiles.map((file) => <article key={file.id} className="space-y-2 rounded-xl border border-[#3A4656] p-3">
          <p className="break-words text-sm font-semibold text-[#EDEAE2]">
            {professionalFileKind(file.path, userId) === "cv" ? "CV" : "Photo"} · {file.name}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={busy || removedPaths.has(file.path)} onClick={() => void view(file)}>View</Button>
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { setError(""); setMessage(""); setDeleteId(file.id); }}>Delete file</Button>
          </div>
          {signed?.id === file.id && <a href={signed.url} target="_blank" rel="noopener noreferrer"
            className="inline-block text-sm text-[#3FD1E0] underline">Open file (link expires in 60 seconds)</a>}
          {deleteId === file.id && <div className="space-y-2 rounded-xl bg-red-950/30 p-3">
            <p className="text-sm text-red-200">Delete this file? This cannot be undone.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void remove(file)}>
                {removedPaths.has(file.path) ? "Retry record deletion" : "Confirm delete"}
              </Button>
              {!removedPaths.has(file.path) && <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => setDeleteId("")}>Cancel</Button>}
            </div>
          </div>}
        </article>)}
      </>}
      {busy && <p role="status" className="text-sm text-[#B7B2A6]">Working…</p>}
    </section>
  );
}
