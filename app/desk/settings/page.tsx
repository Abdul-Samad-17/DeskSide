import { SettingsShell } from "@/components/account/SettingsShell";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const claims = await requireAuthenticatedUser();
  return <SettingsShell key={claims.sub} userId={claims.sub} />;
}
