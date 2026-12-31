"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, UserRoundPlus } from "lucide-react";
import { GoogleOAuthButton } from "@/components/auth/GoogleOAuthButton";
import { PasswordField } from "@/components/ui/PasswordField";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  ACCOUNT_PASSWORD_REQUIREMENT,
  validateAccountPassword,
} from "@/lib/auth/password-policy";
import { GateScreenWrapper } from "@/components/auth/GateScreenWrapper";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/auth/TurnstileWidget";
import { useHydrated } from "@/lib/use-hydrated";

const fieldClassName =
  "w-full min-h-[46px] px-4 py-2.5 text-base bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] placeholder:text-[#7B8490] focus:outline-none focus:border-[#F2B84B] focus:ring-2 focus:ring-[#F2B84B]/50 transition-all disabled:opacity-60";
const duplicateAccountCodes = new Set([
  "email_exists",
  "user_already_exists",
  "identity_already_exists",
  "email_conflict_identity_not_deletable",
]);

export function SignUpForm() {
  const hydrated = useHydrated();
  const router = useRouter();
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    const passwordValidation = validateAccountPassword(password);
    if (!passwordValidation.valid) {
      setError(passwordValidation.message ?? ACCOUNT_PASSWORD_REQUIREMENT);
      return;
    }
    if (!captchaToken) {
      setError("Complete the security check before continuing.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const supabase = getSupabaseBrowserClient();
      // Keep every Supabase response on the same path to avoid revealing account status.
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { captchaToken },
      });

      const isDuplicateAccountError =
        signUpError &&
        (duplicateAccountCodes.has(signUpError.code ?? "") ||
          signUpError.message.toLowerCase().includes("already registered"));
      if (signUpError && !isDuplicateAccountError) {
        setError(
          "We couldn't complete sign-up or confirm delivery. Check your password and security check, then try again later.",
        );
        return;
      }

      router.replace(`/verify?email=${encodeURIComponent(email.trim())}&sent=1`);
    } catch {
      setError("We couldn’t submit your request. Check your connection and try again.");
    } finally {
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      setLoading(false);
    }
  };

  return (
    <GateScreenWrapper badgeText="Create account">
      <section className="w-full max-w-md my-auto z-10">
        <div className="bg-[#1B2A3D]/95 backdrop-blur-xl border border-[#3A4656] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 glow-lamp">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#0F1A28] border border-[#F2B84B]/50 flex items-center justify-center text-[#F2B84B] shadow-lg glow-lamp">
              <UserRoundPlus className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-wide">
              Create your DeskSide account
            </h1>
            <p className="text-sm text-[#B7B2A6] leading-relaxed">
              We’ll send a six-digit code if this address can receive one.
            </p>
          </div>

          <form
            method="post"
            onSubmit={handleSubmit}
            className="space-y-4"
            aria-busy={loading}
          >
            <div>
              <label
                htmlFor="signup-email"
                className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
              >
                Email address
              </label>
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                disabled={loading}
                className={fieldClassName}
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
              >
                Password
              </label>
              <PasswordField
                id="signup-password"
                name="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                required
                minLength={10}
                disabled={loading}
                aria-describedby="password-requirement"
                className={fieldClassName}
              />
              <p id="password-requirement" className="mt-1.5 text-xs text-[#B7B2A6]">
                {ACCOUNT_PASSWORD_REQUIREMENT}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider">
                Security check
              </p>
              <TurnstileWidget
                ref={turnstileRef}
                onTokenChange={setCaptchaToken}
              />
            </div>

            {error ? (
              <p role="alert" className="p-3 rounded-xl bg-red-950/50 border border-red-800/60 text-red-200 text-sm text-center">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!hydrated || loading}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#B9895C] to-[#A9764F] hover:from-[#A9764F] hover:to-[#7A5236] text-[#1B2A3D] shadow-lg active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                  Sending code…
                </>
              ) : (
                "Continue"
              )}
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs text-[#7B8490]" aria-hidden="true">
            <span className="h-px flex-1 bg-[#3A4656]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#3A4656]" />
          </div>
          <GoogleOAuthButton disabled={loading} />

          <p className="text-center text-sm text-[#B7B2A6]">
            Already started?{" "}
            <Link href="/verify" className="text-[#F2B84B] hover:underline">
              Enter a code
            </Link>
          </p>
        </div>
      </section>
    </GateScreenWrapper>
  );
}
