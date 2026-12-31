"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, MailCheck } from "lucide-react";
import { GateScreenWrapper } from "@/components/auth/GateScreenWrapper";
import { PasswordField } from "@/components/ui/PasswordField";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/auth/TurnstileWidget";
import {
  ACCOUNT_PASSWORD_REQUIREMENT,
  validateAccountPassword,
} from "@/lib/auth/password-policy";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { useHydrated } from "@/lib/use-hydrated";

const fieldClassName =
  "w-full min-h-[46px] px-4 py-2.5 text-base bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] placeholder:text-[#7B8490] focus:outline-none focus:border-[#F2B84B] focus:ring-2 focus:ring-[#F2B84B]/50 transition-all disabled:opacity-60";

const neutralResetNotice =
  "If an account can receive a reset code at this address, check your inbox and spam folder. You can request another code after 60 seconds.";

type ResetStep = "request" | "code" | "password" | "signout";
type BusyAction = "request" | "verify" | "resend" | "update" | "signout" | "";

export function ResetPasswordForm() {
  const hydrated = useHydrated();
  const router = useRouter();
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const newPasswordInputRef = useRef<HTMLInputElement>(null);
  const signOutButtonRef = useRef<HTMLButtonElement>(null);
  const previousStepRef = useRef<ResetStep | null>(null);
  const [step, setStep] = useState<ResetStep>("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<BusyAction>("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setResendSeconds((remaining) => Math.max(remaining - 1, 0));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  useEffect(() => {
    const previousStep = previousStepRef.current;
    previousStepRef.current = step;
    if (previousStep !== null && previousStep !== step) {
      if (step === "request") emailInputRef.current?.focus();
      if (step === "code") codeInputRef.current?.focus();
      if (step === "password") newPasswordInputRef.current?.focus();
    }
  }, [step]);

  useEffect(() => {
    if (step === "signout" && busyAction === "" && error) {
      signOutButtonRef.current?.focus();
    }
  }, [busyAction, error, step]);

  const startCodeStep = (nextEmail: string) => {
    setEmail(nextEmail);
    setCode("");
    setStep("code");
    setError("");
    setNotice(neutralResetNotice);
    setResendSeconds(60);
  };

  const handleRequestCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busyAction) return;

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError("Enter your email address first.");
      return;
    }
    if (!captchaToken) {
      setError("Complete the security check before requesting a reset code.");
      return;
    }

    setBusyAction("request");
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: requestError } =
        await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          captchaToken,
        });

      if (requestError?.code === "captcha_failed") {
        setError("The security check failed. Complete it again and try.");
        return;
      }

      if (requestError) {
        // Normalize all returned auth errors to avoid exposing account status.
        startCodeStep(normalizedEmail);
        return;
      }

      startCodeStep(normalizedEmail);
    } catch {
      setError("We couldn't submit the reset request. Check your connection and try again.");
    } finally {
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      setBusyAction("");
    }
  };

  const handleVerifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busyAction || code.length !== 6 || !email) return;

    setBusyAction("verify");
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "recovery",
      });

      if (verifyError) {
        setError("That code couldn't be verified. Check it and try again, or request another code.");
        return;
      }

      setStep("password");
      setNotice("Code verified. Choose your new password.");
    } catch {
      setError("We couldn't verify the code right now. Check your connection and try again.");
    } finally {
      setBusyAction("");
    }
  };

  const handleResendCode = async () => {
    if (busyAction || resendSeconds > 0 || !email) return;
    if (!captchaToken) {
      setError("Complete the security check before requesting another code.");
      return;
    }

    setBusyAction("resend");
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: resendError } =
        await supabase.auth.resetPasswordForEmail(email, { captchaToken });

      if (resendError?.code === "captcha_failed") {
        setError("The security check failed. Complete it again and try.");
        return;
      }

      // The same neutral response is used for every other account status or delivery error.
      setNotice(neutralResetNotice);
      setResendSeconds(60);
    } catch {
      setNotice(neutralResetNotice);
      setError("");
      setResendSeconds(60);
    } finally {
      turnstileRef.current?.reset();
      setCaptchaToken(null);
      setBusyAction("");
    }
  };

  const signOutOtherSessions = async () => {
    setBusyAction("signout");
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "others",
      });
      if (signOutError) {
        setStep("signout");
        setError("Your password was changed, but we couldn't sign out other sessions. Try again.");
        return;
      }
      router.replace("/desk");
    } catch {
      setStep("signout");
      setError("Your password was changed, but we couldn't sign out other sessions. Try again.");
    } finally {
      setBusyAction("");
    }
  };

  const handleSetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busyAction) return;

    const passwordValidation = validateAccountPassword(newPassword);
    if (!passwordValidation.valid) {
      setError(passwordValidation.message ?? ACCOUNT_PASSWORD_REQUIREMENT);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The passwords don't match. Enter the same password in both fields.");
      return;
    }

    setBusyAction("update");
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        if (updateError.code === "weak_password") {
          setError("Choose a stronger password that meets the listed requirements.");
        } else if (updateError.code === "same_password") {
          setError("Choose a password different from your current password.");
        } else {
          setError("We couldn't update your password. Please try again.");
        }
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      setStep("signout");
      await signOutOtherSessions();
    } catch {
      setError("We couldn't update your password. Please try again.");
    } finally {
      setBusyAction("");
    }
  };

  const stepHeading = {
    request: "Reset your password",
    code: "Enter your reset code",
    password: "Choose a new password",
    signout: "Password updated",
  }[step];

  return (
    <GateScreenWrapper badgeText="Password reset">
      <section className="w-full max-w-md my-auto z-10">
        <div className="bg-[#1B2A3D]/95 backdrop-blur-xl border border-[#3A4656] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 glow-lamp">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#0F1A28] border border-[#3FD1E0]/50 flex items-center justify-center text-[#3FD1E0] shadow-lg glow-monitor">
              {step === "request" || step === "code" ? (
                <MailCheck className="w-6 h-6" aria-hidden="true" />
              ) : (
                <KeyRound className="w-6 h-6" aria-hidden="true" />
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-wide">
              {stepHeading}
            </h1>
            <p className="text-sm text-[#B7B2A6] leading-relaxed">
              {step === "request"
                ? "Enter your account email and we'll send a six-digit reset code if it can receive one."
                : step === "code"
                  ? `Enter the six-digit code sent to ${email}.`
                  : step === "password"
                    ? "Your reset code is verified. Set a new password for your account."
                    : "Sign out other sessions to finish securing your account."}
            </p>
          </div>

          {step === "request" ? (
              <form
                method="post"
                onSubmit={handleRequestCode}
                className="space-y-4"
                aria-busy={busyAction !== ""}
              >
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
                >
                  Email address
                </label>
                <input
                  ref={emailInputRef}
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  disabled={busyAction !== ""}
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

              {error ? <p role="alert" className="text-sm text-red-200">{error}</p> : null}

              <button
                type="submit"
                disabled={!hydrated || busyAction !== ""}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#B9895C] to-[#A9764F] hover:from-[#A9764F] hover:to-[#7A5236] text-[#1B2A3D] shadow-lg active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busyAction === "request" ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />Sending code…</>
                ) : "Send reset code"}
              </button>
            </form>
          ) : null}

          {step === "code" ? (
            <div className="space-y-4">
              <form
                method="post"
                onSubmit={handleVerifyCode}
                className="space-y-4"
                aria-busy={busyAction !== ""}
              >
                <div>
                  <label
                    htmlFor="reset-code"
                    className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
                  >
                    Six-digit code
                  </label>
                  <input
                    ref={codeInputRef}
                    id="reset-code"
                    name="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    required
                    disabled={busyAction !== ""}
                    className={fieldClassName}
                  />
                </div>
                {notice ? <p role="status" className="text-sm text-[#B7B2A6]">{notice}</p> : null}
                {error ? <p role="alert" className="text-sm text-red-200">{error}</p> : null}
                <button
                  type="submit"
                  disabled={!hydrated || busyAction !== "" || code.length !== 6}
                  className="w-full min-h-[46px] px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#B9895C] to-[#A9764F] hover:from-[#A9764F] hover:to-[#7A5236] text-[#1B2A3D] shadow-lg active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {busyAction === "verify" ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />Checking code…</>
                  ) : "Verify code"}
                </button>
              </form>

              <div className="border-t border-[#3A4656] pt-4 space-y-3">
                <p className="text-sm text-[#B7B2A6]">
                  {resendSeconds > 0
                    ? `You can request another code in ${resendSeconds} seconds.`
                    : "Didn't get a code? Complete the security check to request another."}
                </p>
                {resendSeconds === 0 ? (
                  <TurnstileWidget
                    ref={turnstileRef}
                    onTokenChange={setCaptchaToken}
                  />
                ) : null}
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={busyAction !== "" || resendSeconds > 0}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#3A4656] text-sm font-semibold text-[#EDEAE2] hover:border-[#F2B84B] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {busyAction === "resend"
                    ? "Requesting code…"
                    : resendSeconds > 0
                      ? `Resend code in ${resendSeconds}s`
                      : "Resend code"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("request");
                    setError("");
                    setNotice("");
                    setCaptchaToken(null);
                    setResendSeconds(0);
                  }}
                  disabled={busyAction !== ""}
                  className="w-full min-h-[40px] text-sm text-[#F2B84B] hover:underline disabled:opacity-50"
                >
                  Use a different email
                </button>
              </div>
            </div>
          ) : null}

          {step === "password" ? (
            <form
              method="post"
              onSubmit={handleSetPassword}
              className="space-y-4"
              aria-busy={busyAction !== ""}
            >
              <div>
                <label
                  htmlFor="reset-new-password"
                  className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
                >
                  New password
                </label>
                <PasswordField
                  ref={newPasswordInputRef}
                  id="reset-new-password"
                  name="new-password"
                  visibilityLabel="new password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                  disabled={busyAction !== ""}
                  aria-describedby="reset-password-requirement"
                  className={fieldClassName}
                />
                <p
                  id="reset-password-requirement"
                  className="mt-2 text-xs text-[#B7B2A6]"
                >
                  {ACCOUNT_PASSWORD_REQUIREMENT}
                </p>
              </div>
              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1.5"
                >
                  Confirm new password
                </label>
                <PasswordField
                  id="reset-confirm-password"
                  name="confirm-password"
                  visibilityLabel="confirm password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  disabled={busyAction !== ""}
                  className={fieldClassName}
                />
              </div>
              {notice ? <p role="status" className="text-sm text-[#B7B2A6]">{notice}</p> : null}
              {error ? <p role="alert" className="text-sm text-red-200">{error}</p> : null}
              <button
                type="submit"
                disabled={!hydrated || busyAction !== ""}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#B9895C] to-[#A9764F] hover:from-[#A9764F] hover:to-[#7A5236] text-[#1B2A3D] shadow-lg active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busyAction === "update" ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />Updating password…</>
                ) : "Set new password"}
              </button>
            </form>
          ) : null}

          {step === "signout" ? (
            <div className="space-y-4">
              {error ? <p role="alert" className="text-sm text-red-200">{error}</p> : null}
              <button
                ref={signOutButtonRef}
                type="button"
                onClick={signOutOtherSessions}
                disabled={busyAction !== ""}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#B9895C] to-[#A9764F] hover:from-[#A9764F] hover:to-[#7A5236] text-[#1B2A3D] shadow-lg active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busyAction === "signout" ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />Signing out other sessions…</>
                ) : "Retry signing out other sessions"}
              </button>
            </div>
          ) : null}

          <p className="text-center text-sm text-[#B7B2A6]">
            <Link href="/sign-in" className="text-[#F2B84B] hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      </section>
    </GateScreenWrapper>
  );
}
