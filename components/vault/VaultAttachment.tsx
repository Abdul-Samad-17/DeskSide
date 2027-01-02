"use client";

/* eslint-disable @next/next/no-img-element -- a decrypted blob URL cannot use next/image */
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { VaultPayload } from "@/features/vault/payload";

type Props = { file: NonNullable<VaultPayload["file"]>; open: () => Promise<Uint8Array<ArrayBuffer>> };

export function VaultAttachment({ file, open }: Props) {
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isImage = file.mime.startsWith("image/");

  // The decrypted copy is released when hidden, and when the vault locks.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const run = async (handle: (url: string) => void) => {
    setBusy(true);
    setError("");
    try {
      handle(URL.createObjectURL(new Blob([await open()], { type: file.mime })));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not open the attachment.");
    } finally {
      setBusy(false);
    }
  };

  const download = () =>
    run((url) => {
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    });

  return (
    <div className="space-y-2 rounded-xl bg-[#0F1A28] p-2">
      <p className="text-xs text-[#B7B2A6]">Attachment</p>
      <p className="break-all text-sm">{file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)</p>
      <div className="flex gap-2">
        {isImage && (
          <Button type="button" variant="secondary" size="sm" disabled={busy}
            onClick={() => (preview ? setPreview("") : run(setPreview))}>
            {preview ? "Hide preview" : "Preview"}
          </Button>
        )}
        <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={download}>
          Download
        </Button>
      </div>
      <p className="text-xs text-[#B7B2A6]">A downloaded copy is not encrypted. Delete it when you are done.</p>
      {busy && <p role="status" className="text-xs">Decrypting…</p>}
      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
      {preview && <img src={preview} alt={file.name} className="max-h-80 w-full rounded-lg object-contain" />}
    </div>
  );
}
