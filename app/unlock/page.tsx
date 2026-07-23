"use client";

import { useRouter } from "next/navigation";
import { PasswordGateCard } from "@/components/auth/PasswordGateCard";

export default function UnlockPage() {
  const router = useRouter();

  const handleLogin = async (password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || "Incorrect password" };
      }

      router.push("/desk");
      return { success: true };
    } catch {
      return { success: false, error: "Something went wrong. Please try again." };
    }
  };

  return (
    <PasswordGateCard
      title="Unlock DeskSide"
      subtitle="Enter your primary site password to access your study room desk."
      badgeText="Site Security Gate"
      onSubmitPassword={handleLogin}
    />
  );
}
