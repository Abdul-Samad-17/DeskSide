"use client";

import React from "react";
import {
  Key,
  Pencil,
  Sparkles,
  Book,
  Paperclip,
  Coffee,
  Clock,
  Laptop,
  Smartphone,
} from "lucide-react";
import { HiddenBypass } from "@/components/memory-game/HiddenBypass";

interface GateScreenWrapperProps {
  badgeText: string;
  children: React.ReactNode;
}

export function GateScreenWrapper({
  badgeText,
  children,
}: GateScreenWrapperProps) {
  return (
    <div className="min-h-screen w-full bg-[#0F1A28] text-[#EDEAE2] flex flex-col justify-between p-4 sm:p-6 font-sans relative overflow-hidden">
      {/* Rich Warm Lamp Glow Background Aura */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[600px] h-[360px] sm:h-[600px] rounded-full bg-[#F2B84B]/15 blur-[120px] pointer-events-none"
        aria-hidden="true"
      />

      {/* Cool Monitor Ambient Glow Backdrop */}
      <div
        className="absolute top-[-10%] right-[-5%] w-[300px] sm:w-[450px] h-[300px] sm:h-[450px] rounded-full bg-[#3FD1E0]/10 blur-[100px] pointer-events-none"
        aria-hidden="true"
      />

      {/* 8-10 Scattered Ambient Floating Background Elements (15%-25% opacity, faster varied drift) */}
      <div
        className="absolute top-[12%] left-[8%] text-[#F2B84B]/20 animate-float-fast-1 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Key className="w-10 h-10 sm:w-14 sm:h-14" />
      </div>

      <div
        className="absolute top-[28%] right-[10%] text-[#3FD1E0]/20 animate-float-fast-2 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Pencil className="w-9 h-9 sm:w-12 sm:h-12" />
      </div>

      <div
        className="absolute bottom-[22%] left-[12%] text-[#F2B84B]/25 animate-float-fast-3 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Book className="w-8 h-8 sm:w-11 sm:h-11" />
      </div>

      <div
        className="absolute bottom-[18%] right-[14%] text-[#3FD1E0]/20 animate-float-fast-1 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Laptop className="w-11 h-11 sm:w-16 sm:h-16" />
      </div>

      <div
        className="absolute top-[18%] right-[30%] text-[#F2B84B]/20 animate-float-fast-2 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Sparkles className="w-7 h-7 sm:w-10 sm:h-10" />
      </div>

      <div
        className="absolute bottom-[35%] left-[25%] text-[#B7B2A6]/20 animate-float-fast-3 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Paperclip className="w-8 h-8 sm:w-10 sm:h-10" />
      </div>

      <div
        className="absolute top-[45%] left-[5%] text-[#F2B84B]/20 animate-float-fast-1 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Coffee className="w-8 h-8 sm:w-10 sm:h-10" />
      </div>

      <div
        className="absolute top-[50%] right-[6%] text-[#3FD1E0]/20 animate-float-fast-2 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Smartphone className="w-8 h-8 sm:w-12 sm:h-12" />
      </div>

      <div
        className="absolute bottom-[8%] left-[45%] text-[#B7B2A6]/20 animate-float-fast-3 pointer-events-none z-0"
        aria-hidden="true"
      >
        <Clock className="w-7 h-7 sm:w-9 sm:h-9" />
      </div>

      {/* Persistent Gate Screen Header Bar (Section 9 Spec) */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between z-20 py-2 border-b border-[#3A4656]/50 bg-[#1B2A3D]/40 backdrop-blur-md px-4 sm:px-6 rounded-2xl shadow-lg">
        {/* DESKSIDE Wordmark with Hidden Bypass dot embedded */}
        <div className="flex items-center text-sm sm:text-base font-black text-[#F2B84B] tracking-widest uppercase glow-text-lamp select-none">
          <span>DESK</span>
          <HiddenBypass />
          <span>SIDE</span>
        </div>

        {/* Purpose Pill Badge */}
        <span className="text-[11px] font-semibold text-[#EDEAE2] bg-[#1B2A3D] border border-[#3A4656] px-3 py-1 rounded-full shadow-inner">
          {badgeText}
        </span>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-center my-4 z-10">
        {children}
      </main>

      {/* Persistent Gate Screen Footer */}
      <footer className="w-full text-center text-xs text-[#B7B2A6]/60 py-2 z-10 select-none">
        DeskSide &copy; 2026 — Protected Personal Vault
      </footer>
    </div>
  );
}
