import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk/DeskShell";

export default async function DeskPage() {
  const session = await getSession();
  if (!session) redirect("/unlock");

  return <DeskShell />;
}
