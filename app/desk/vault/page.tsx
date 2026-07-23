"use client";

import { useRouter } from "next/navigation";
import { PasswordGateCard } from "@/components/auth/PasswordGateCard";

export default function VaultEntrancePage() {
  const router = useRouter();

  const handleUnlockVault = async (password: string) => {
    try {
      const res = await fetch("/api/vault/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vaultPassword: password }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || "Incorrect password" };
      }

      router.push("/desk/vault/unlocked");
      return { success: true };
    } catch {
      return { success: false, error: "Something went wrong. Please try again." };
    }
  };

  return (
    <PasswordGateCard
      title="Unlock Study Room Safe"
      subtitle="Enter your secondary vault passphrase to issue a 10-minute encrypted access token."
      badgeText="Vault Security Gate"
      onSubmitPassword={handleUnlockVault}
      backLink="/desk"
      backLinkLabel="← Desk"
    />
  );
}
