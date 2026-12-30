import Link from "next/link";
import { RebuildNotice } from "@/components/ui/RebuildNotice";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export default async function VaultPage() {
  await requireAuthenticatedUser();
  return (
    <main className="min-h-screen bg-[#0F1A28] flex flex-col items-center justify-center gap-4 p-4">
      <div className="w-full max-w-sm">
        <RebuildNotice feature="The vault" />
      </div>
      <Link href="/desk" className="text-sm font-semibold text-[#F2B84B] underline">
        Back to desk
      </Link>
    </main>
  );
}
