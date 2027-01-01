import { VaultShell } from "@/components/vault/VaultShell";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export default async function VaultPage() {
  const claims = await requireAuthenticatedUser();
  return <VaultShell key={claims.sub} userId={claims.sub} />;
}
