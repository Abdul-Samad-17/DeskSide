import { VaultEntranceClient } from "@/components/auth/VaultEntranceClient";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export default async function VaultEntrancePage() {
  await requireAuthenticatedUser();
  return <VaultEntranceClient />;
}
