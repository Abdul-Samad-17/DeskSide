"use client";

import React, { useState } from "react";
import { Lock, Loader2, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { GateScreenWrapper } from "./GateScreenWrapper";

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
  const [showPassword, setShowPassword] = useState(false);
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
    <GateScreenWrapper badgeText={badgeText}>
      <div className="w-full max-w-md my-auto z-10 space-y-4">
        {backLink && (
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => router.push(backLink)}
              className="inline-flex items-center min-h-[44px] px-3.5 text-xs font-semibold text-[#B7B2A6] hover:text-[#EDEAE2] rounded-xl hover:bg-[#1B2A3D] transition-all border border-[#3A4656]/50 bg-[#0F1A28]/60"
            >
              <ArrowLeft className="w-4 h-4 mr-1 text-[#3FD1E0]" />
              {backLinkLabel}
            </button>
          </div>
        )}

        <div
          className={`w-full bg-[#1B2A3D]/95 backdrop-blur-xl border border-[#3A4656] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 glow-lamp ${
            isShaking ? "animate-shake border-red-500/60" : ""
          }`}
        >
          {/* Card Title & Icon Header */}
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#0F1A28] border border-[#F2B84B]/50 flex items-center justify-center text-[#F2B84B] shadow-lg glow-lamp">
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
          <form
            onSubmit={handleSubmit}
            className="space-y-4"
            aria-busy={loading}
          >
            <div>
              <label
                htmlFor="passwordInput"
                className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="passwordInput"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  disabled={loading}
                  autoComplete="current-password"
                  className="w-full min-h-[46px] pl-4 pr-12 py-2.5 text-base font-mono bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] placeholder:text-[#3A4656] focus:outline-none focus:border-[#F2B84B] focus:ring-2 focus:ring-[#F2B84B]/50 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#B7B2A6] hover:text-[#EDEAE2] rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#F2B84B]/50"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 text-[#F2B84B]" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-950/50 border border-red-800/60 text-red-200 text-xs font-medium text-center animate-in fade-in duration-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#B9895C] to-[#A9764F] hover:from-[#A9764F] hover:to-[#7A5236] text-[#1B2A3D] shadow-lg active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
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
      </div>
    </GateScreenWrapper>
  );
}
