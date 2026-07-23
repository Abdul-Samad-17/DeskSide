import { getSession, getVaultToken } from "@/lib/session";
import { redirect } from "next/navigation";
import { VaultUnlockedShell } from "@/components/vault/VaultUnlockedShell";

export default async function VaultUnlockedPage() {
  const session = await getSession();
  if (!session) redirect("/unlock");

  const vaultToken = await getVaultToken();
  if (!vaultToken) redirect("/desk/vault");

  return <VaultUnlockedShell />;
}
