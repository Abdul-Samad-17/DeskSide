"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { GateScreenWrapper } from "@/components/auth/GateScreenWrapper";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/auth/TurnstileWidget";
import { useHydrated } from "@/lib/use-hydrated";

const fieldClassName =
  "w-full min-h-[46px] px-4 py-2.5 text-base bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] placeholder:text-[#7B8490] focus:outline-none focus:border-[#F2B84B] focus:ring-2 focus:ring-[#F2B84B]/50 transition-all disabled:opacity-60";
const nonEnumeratingResendCodes = new Set([
  "email_exists",
  "user_already_exists",
  "identity_already_exists",
  "user_not_found",
  "email_not_confirmed",
]);

interface VerifyEmailFormProps {
  email: string;
  initialCooldown: boolean;
}

export function VerifyEmailForm({
  email,
  initialCooldown,
}: VerifyEmailFormProps) {
  const hydrated = useHydrated();
  const router = useRouter();
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [code, setCode] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(
    initialCooldown
      ? "If a code was sent to this address, check your inbox and spam folder."
      : "",
  );
  const [resendSeconds, setResendSeconds] = useState(initialCooldown ? 60 : 0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setResendSeconds((remaining) => Math.max(remaining - 1, 0));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || code.length !== 6 || !email) return;

    setLoading(true);
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "email",
      });

      if (verifyError) {
        setError("That code could not be verified. Check it and try again, or request another code.");
        return;
      }

      router.replace("/desk");
    } catch {
      setError("We couldn’t verify the code right now. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendLoading || resendSeconds > 0 || !email) return;
    if (!captchaToken) {
      setError("Complete the security check before requesting another code.");
      return;
    }

    setResendLoading(true);
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { captchaToken },
      });

      const isNonEnumeratingResendError =
        resendError &&
        (nonEnumeratingResendCodes.has(resendError.code ?? "") ||
          resendError.message.toLowerCase().includes("already registered"));
      if (resendError && !isNonEnumeratingResendError) {
        setError(
          "We couldn't confirm delivery. If a code can be sent, it may arrive shortly. Please try again later.",
        );
      } else {
        setNotice("If a code can be sent to this address, it will arrive shortly.");
      }
    } catch {
      setError(
        "We couldn't confirm delivery. If a code can be sent, it may arrive shortly. Please try again later.",
      );
    } finally {
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      setResendSeconds(60);
      setResendLoading(false);
    }
  };

  if (!email) {
    return (
      <GateScreenWrapper badgeText="Verify email">
        <section className="w-full max-w-md my-auto z-10 bg-[#1B2A3D]/95 border border-[#3A4656] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5 text-center">
          <h1 className="text-xl font-bold">Enter your email code</h1>
          <p className="text-sm text-[#B7B2A6]">
            Open this page from sign-up, or start with your email address.
          </p>
          <Link href="/sign-up" className="inline-flex min-h-[44px] items-center text-[#F2B84B] hover:underline">
            Go to sign-up
          </Link>
        </section>
      </GateScreenWrapper>
    );
  }

  return (
    <GateScreenWrapper badgeText="Verify email">
      <section className="w-full max-w-md my-auto z-10">
        <div className="bg-[#1B2A3D]/95 backdrop-blur-xl border border-[#3A4656] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 glow-lamp">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#0F1A28] border border-[#3FD1E0]/50 flex items-center justify-center text-[#3FD1E0] shadow-lg glow-monitor">
              <MailCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-wide">
              Check your email
            </h1>
            <p className="text-sm text-[#B7B2A6] leading-relaxed">
              Enter the six-digit code for this address. If a code was sent, it may take a minute to arrive.
            </p>
          </div>

          <div>
            <label
              htmlFor="verify-email"
              className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
            >
              Email address
            </label>
            <input
              id="verify-email"
              type="email"
              value={email}
              readOnly
              className={fieldClassName}
            />
          </div>

          <form
            method="post"
            onSubmit={handleVerify}
            className="space-y-4"
            aria-busy={loading}
          >
            <div>
              <label
                htmlFor="verify-code"
                className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
              >
                Six-digit code
              </label>
              <input
                id="verify-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                disabled={loading}
                className={`${fieldClassName} text-center tracking-[0.45em] font-mono text-xl`}
              />
            </div>

            {error ? (
              <p role="alert" className="p-3 rounded-xl bg-red-950/50 border border-red-800/60 text-red-200 text-sm text-center">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p role="status" aria-live="polite" className="p-3 rounded-xl bg-[#0F1A28] border border-[#3A4656] text-[#B7B2A6] text-sm text-center">
                {notice}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!hydrated || loading || code.length !== 6}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#B9895C] to-[#A9764F] hover:from-[#A9764F] hover:to-[#7A5236] text-[#1B2A3D] shadow-lg active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                  Verifying…
                </>
              ) : (
                "Verify and open DeskSide"
              )}
            </button>
          </form>

          <div className="space-y-3 border-t border-[#3A4656] pt-4">
            <p className="text-center text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider">
              Need another code?
            </p>
            {resendSeconds === 0 ? (
              <TurnstileWidget
                ref={turnstileRef}
                onTokenChange={setCaptchaToken}
              />
            ) : (
              <p className="text-center text-sm text-[#B7B2A6]" role="status" aria-live="polite">
                You can request another code in {resendSeconds} seconds.
              </p>
            )}
            <button
              type="button"
              onClick={handleResend}
              disabled={resendLoading || resendSeconds > 0 || !captchaToken}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#3A4656] text-sm font-semibold text-[#EDEAE2] hover:border-[#3FD1E0] hover:text-[#3FD1E0] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {resendLoading
                ? "Sending…"
                : resendSeconds > 0
                  ? `Wait ${resendSeconds}s to resend`
                  : "Resend code"}
            </button>
          </div>

          <p className="text-center text-sm text-[#B7B2A6]">
            Wrong address?{" "}
            <Link href="/sign-up" className="text-[#F2B84B] hover:underline">
              Start again
            </Link>
          </p>
        </div>
      </section>
    </GateScreenWrapper>
  );
}
