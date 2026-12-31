"use client";

import React, { useState } from "react";
import { Copy, Check, Trash2 } from "lucide-react";

interface CopyFieldProps {
  label: string;
  value: string;
  isMonospace?: boolean;
  isSensitive?: boolean;
  linkUrl?: string;
  onRemove?: () => void;
}

function getHttpLink(value: string | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function CopyField({
  label,
  value,
  isMonospace = false,
  isSensitive = false,
  linkUrl,
  onRemove,
}: CopyFieldProps) {
  const [copied, setCopied] = useState(false);
  const href = getHttpLink(linkUrl);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 800);
    } catch {
      // Fallback if clipboard API fails
      const textarea = document.createElement("textarea");
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 800);
    }
  };

  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-[#0F1A28]/70 border border-[#3A4656]/60 hover:border-[#3A4656] transition-colors group">
      <div className="flex-1 min-w-0 pr-3">
        <span className="block text-[11px] sm:text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider">
          {label}
        </span>
        {href && !isSensitive ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-xs sm:text-sm text-[#3FD1E0] truncate mt-0.5 hover:underline focus-visible:outline-2 focus-visible:outline-[#3FD1E0]"
          >
            {value}
          </a>
        ) : <span
          className={`block text-xs sm:text-sm text-[#EDEAE2] truncate mt-0.5 ${
            isMonospace ? "font-mono tracking-wide text-amber-200/90" : ""
          }`}
        >
          {isSensitive ? "••••••••••••" : value || "—"}
        </span>}
      </div>

      <div className="flex shrink-0 gap-1">
      <button
        type="button"
        onClick={handleCopy}
        disabled={!value}
        aria-label={`Copy ${label}`}
        title={`Copy ${label}`}
        className="relative flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-[#2B2B2E] hover:bg-[#3A4656] active:scale-95 text-[#B7B2A6] hover:text-[#EDEAE2] transition-all focus:outline-none focus:ring-2 focus:ring-[#5DCAA5]/50 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
      >
        {copied ? (
          <Check className="w-4 h-4 text-[#5DCAA5] animate-in zoom-in-50 duration-150" />
        ) : (
          <Copy className="w-4 h-4" />
        )}
        {copied && (
          <span className="absolute -top-7 right-0 px-2 py-0.5 text-[10px] font-semibold text-[#1B2A3D] bg-[#5DCAA5] rounded shadow-md pointer-events-none whitespace-nowrap animate-in fade-in slide-in-from-bottom-1 duration-150">
            Copied!
          </span>
        )}
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          title={`Remove ${label}`}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#B7B2A6] hover:bg-red-950/50 hover:text-red-200 focus-visible:ring-2 focus-visible:ring-[#F2B84B]"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
      </div>
    </div>
  );
}
