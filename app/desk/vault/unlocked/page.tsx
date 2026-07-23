import { getSession, getVaultToken } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function VaultUnlockedPage() {
  const session = await getSession();
  if (!session) redirect("/unlock");

  const vaultToken = await getVaultToken();
  if (!vaultToken) redirect("/desk/vault");

  return (
    <main style={{ padding: "2rem", fontFamily: "monospace" }}>
      <h1>DeskSide — Safe Unlocked</h1>
      <p style={{ color: "#666", marginBottom: "1rem" }}>
        [Unstyled test page — Phase 2 verification only]
      </p>
      <p>🔐 Vault Token Verified! Short-lived token is active.</p>
      <p style={{ marginTop: "1rem" }}>
        <a href="/desk">← Back to Desk</a>
      </p>
    </main>
  );
}
