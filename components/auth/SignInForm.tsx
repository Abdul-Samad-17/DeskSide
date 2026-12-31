"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogIn } from "lucide-react";
import { GoogleOAuthButton } from "@/components/auth/GoogleOAuthButton";
import { PasswordField } from "@/components/ui/PasswordField";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { GateScreenWrapper } from "@/components/auth/GateScreenWrapper";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/auth/TurnstileWidget";
import { useHydrated } from "@/lib/use-hydrated";

const fieldClassName =
  "w-full min-h-[46px] px-4 py-2.5 text-base bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] placeholder:text-[#7B8490] focus:outline-none focus:border-[#F2B84B] focus:ring-2 focus:ring-[#F2B84B]/50 transition-all disabled:opacity-60";

interface SignInFormProps {
  oauthError?: boolean;
}

export function SignInForm({ oauthError = false }: SignInFormProps) {
  const hydrated = useHydrated();
  const router = useRouter();
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    oauthError ? "We couldn't complete sign-in. Please try again." : "",
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    if (!captchaToken) {
      setError("Complete the security check before signing in.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
        options: { captchaToken },
      });

      if (signInError?.code === "email_not_confirmed") {
        router.replace(`/verify?email=${encodeURIComponent(email.trim())}`);
        return;
      }

      if (signInError) {
        setError(
          signInError.code === "invalid_credentials"
            ? "Email or password is incorrect"
            : "We couldn't sign you in right now. Please try again.",
        );
        return;
      }

      router.replace("/desk");
    } catch {
      setError("We couldn't complete sign-in right now. Please try again.");
    } finally {
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      setPassword("");
      setLoading(false);
    }
  };

  return (
    <GateScreenWrapper badgeText="Sign in">
      <section className="w-full max-w-md my-auto z-10">
        <div className="bg-[#1B2A3D]/95 backdrop-blur-xl border border-[#3A4656] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 glow-lamp">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#0F1A28] border border-[#F2B84B]/50 flex items-center justify-center text-[#F2B84B] shadow-lg glow-lamp">
              <LogIn className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-wide">
              Sign in to DeskSide
            </h1>
            <p className="text-sm text-[#B7B2A6] leading-relaxed">
              Use the email address and password for your account.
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
                htmlFor="signin-email"
                className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
              >
                Email address
              </label>
              <input
                id="signin-email"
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
                htmlFor="signin-password"
                className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
              >
                Password
              </label>
              <PasswordField
                id="signin-password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                disabled={loading}
                className={fieldClassName}
              />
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
              <p
                role="alert"
                className="p-3 rounded-xl bg-red-950/50 border border-red-800/60 text-red-200 text-sm text-center"
              >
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
                  Signing in…
                </>
              ) : (
                "Sign in"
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
            <Link href="/reset" className="text-[#F2B84B] hover:underline">
              Forgot password?
            </Link>
          </p>

          <p className="text-center text-sm text-[#B7B2A6]">
            New to DeskSide?{" "}
            <Link href="/sign-up" className="text-[#F2B84B] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </GateScreenWrapper>
  );
}
