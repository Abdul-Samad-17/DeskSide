"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

interface GoogleOAuthButtonProps {
  disabled?: boolean;
}

export function GoogleOAuthButton({
  disabled = false,
}: GoogleOAuthButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleContinueWithGoogle = async () => {
    if (loading || disabled) return;

    setLoading(true);
    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", "/desk");
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl.toString() },
      });

      if (error) {
        router.replace("/sign-in?error=oauth");
      }
    } catch {
      router.replace("/sign-in?error=oauth");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleContinueWithGoogle}
      disabled={disabled || loading}
      aria-busy={loading}
      className="w-full min-h-[46px] px-5 py-3 rounded-xl border border-[#3A4656] bg-[#0F1A28] hover:border-[#F2B84B] text-[#EDEAE2] font-semibold text-sm transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
          Connecting to Google…
        </>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="mr-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-[#4285F4]"
          >
            G
          </span>
          Continue with Google
        </>
      )}
    </button>
  );
}
