"use client";

import React, { useState } from "react";
import { Key, Pencil, Lock, Loader2, Sparkles, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

interface PasswordGateCardProps {
  title: string;
  subtitle: string;
  badgeText: string;
  onSubmitPassword: (password: string) => Promise<{ success: boolean; error?: string }>;
  backLink?: string;
  backLinkLabel?: string;
}

export function PasswordGateCard({
  title,
  subtitle,
  badgeText,
  onSubmitPassword,
  backLink,
  backLinkLabel = "← Back",
}: PasswordGateCardProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loading) return;

    setLoading(true);
    setError("");

    const result = await onSubmitPassword(password);

    if (!result.success) {
      setError(result.error || "Incorrect password");
      setLoading(false);
      // Trigger card shake animation
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 450);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0F1A28] text-[#EDEAE2] flex flex-col items-center justify-between p-4 sm:p-6 font-sans relative overflow-hidden">
      {/* Soft Warm Lamp Glow Background Blur */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[500px] h-[340px] sm:h-[500px] rounded-full bg-[#F2B84B]/10 blur-[100px] pointer-events-none"
        aria-hidden="true"
      />

      {/* Floating Low-Opacity Ambient Room Elements */}
      <div
        className="absolute top-[15%] left-[10%] sm:left-[18%] text-[#F2B84B]/15 animate-float-slow pointer-events-none"
        aria-hidden="true"
      >
        <Key className="w-12 h-12 sm:w-16 sm:h-16" />
      </div>

      <div
        className="absolute bottom-[20%] right-[10%] sm:right-[18%] text-[#3FD1E0]/15 animate-float-reverse pointer-events-none"
        aria-hidden="true"
      >
        <Pencil className="w-10 h-10 sm:w-14 sm:h-14" />
      </div>

      <div
        className="absolute top-[25%] right-[15%] text-[#F2B84B]/20 animate-pulse pointer-events-none"
        aria-hidden="true"
      >
        <Sparkles className="w-6 h-6" />
      </div>

      {/* Top Header / Back Nav */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between z-10 pt-2">
        {backLink ? (
          <button
            onClick={() => router.push(backLink)}
            className="inline-flex items-center min-h-[44px] px-3 text-xs font-semibold text-[#B7B2A6] hover:text-[#EDEAE2] rounded-xl hover:bg-[#1B2A3D] transition-all"
          >
            <ArrowLeft className="w-4 h-4 mr-1 text-[#3FD1E0]" />
            {backLinkLabel}
          </button>
        ) : (
          <div className="text-xs font-bold text-[#F2B84B] tracking-wider uppercase">
            DeskSide
          </div>
        )}
        <span className="text-[11px] font-semibold text-[#B7B2A6] bg-[#1B2A3D]/80 border border-[#3A4656] px-2.5 py-1 rounded-full">
          {badgeText}
        </span>
      </header>

      {/* Centered Password Gate Card */}
      <main className="w-full max-w-md my-auto z-10">
        <div
          className={`w-full bg-[#1B2A3D]/90 backdrop-blur-xl border border-[#3A4656] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 ${
            isShaking ? "animate-shake border-red-500/60" : ""
          }`}
        >
          {/* Card Title & Icon Header */}
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#0F1A28] border border-[#F2B84B]/40 flex items-center justify-center text-[#F2B84B] shadow-lg">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#EDEAE2] tracking-wide">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-[#B7B2A6] leading-relaxed max-w-xs">
              {subtitle}
            </p>
          </div>

          {/* Form Area */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="passwordInput"
                className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
              >
                Password
              </label>
              <input
                id="passwordInput"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                autoFocus
                autoComplete="current-password"
                className="w-full min-h-[46px] px-4 py-2.5 text-base font-mono bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] placeholder:text-[#3A4656] focus:outline-none focus:border-[#F2B84B] focus:ring-2 focus:ring-[#F2B84B]/40 transition-all"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-950/50 border border-red-800/60 text-red-200 text-xs font-medium text-center animate-in fade-in duration-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#B9895C] to-[#A9764F] hover:from-[#A9764F] hover:to-[#7A5236] text-[#1B2A3D] shadow-lg hover:shadow-amber-900/20 active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin text-[#1B2A3D]" />
                  Verifying Passcode…
                </>
              ) : (
                "Unlock Entry"
              )}
            </button>
          </form>
        </div>
      </main>

      {/* Footer Line */}
      <footer className="w-full text-center text-xs text-[#B7B2A6]/50 pb-2 z-10">
        DeskSide &copy; 2026 — Protected Personal Vault
      </footer>
    </div>
  );
}
