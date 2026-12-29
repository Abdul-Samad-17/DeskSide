import { getVaultToken } from "@/lib/session";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { VaultUnlockedShell } from "@/components/vault/VaultUnlockedShell";

export default async function VaultUnlockedPage() {
  await requireAuthenticatedUser();

  const vaultToken = await getVaultToken();
  if (!vaultToken) redirect("/desk/vault");

  return <VaultUnlockedShell />;
}
