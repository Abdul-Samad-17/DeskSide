import { useEffect } from "react";
import { isIdle } from "@/features/vault/rules";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

/** Locks on inactivity, sign-out (including from another tab) and when the page is put away. */
export function useVaultAutoLock(active: boolean, userId: string, lock: () => void) {
  useEffect(() => {
    if (!active) return;
    let last = Date.now();
    const check = () => {
      if (isIdle(last, Date.now())) lock();
    };
    // Check before recording activity, so waking a sleeping computer locks instead of resetting.
    const touch = () => {
      check();
      last = Date.now();
    };
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    for (const name of events) window.addEventListener(name, touch, { passive: true });
    window.addEventListener("pagehide", lock);
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, 15_000);
    const { data } = getSupabaseBrowserClient().auth.onAuthStateChange((event, session) => {
      // Another account signing in from a second tab must not inherit an open vault.
      if (event === "SIGNED_OUT" || (session && session.user.id !== userId)) lock();
    });
    return () => {
      for (const name of events) window.removeEventListener(name, touch);
      window.removeEventListener("pagehide", lock);
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(timer);
      data.subscription.unsubscribe();
    };
  }, [active, userId, lock]);
}
