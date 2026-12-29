import { DeskShell } from "@/components/desk/DeskShell";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export default async function DeskPage() {
  await requireAuthenticatedUser();

  return <DeskShell />;
}
