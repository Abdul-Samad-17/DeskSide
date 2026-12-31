"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, subtitle, children }: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-[#1B2A3D] border border-[#3A4656] text-[#EDEAE2] rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] max-h-[85dvh] sm:max-h-[80dvh] animate-in zoom-in-95 slide-in-from-bottom-2 duration-300 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#3A4656] bg-[#0F1A28]/60">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#EDEAE2] tracking-wide">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] sm:text-xs text-[#B7B2A6] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#B7B2A6] hover:text-[#EDEAE2] hover:bg-[#3A4656]/50 active:scale-95 rounded-xl transition-all shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="min-h-0 p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-3 sm:space-y-4">{children}</div>
      </div>
    </div>
  );
}
