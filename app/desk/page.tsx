import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function DeskPage() {
  const session = await getSession();
  if (!session) redirect("/unlock");

  return (
    <main style={{ padding: "2rem", fontFamily: "monospace" }}>
      <h1>DeskSide — Desk</h1>
      <p style={{ color: "#666", marginBottom: "1rem" }}>
        [Unstyled test page — Phase 2 verification only]
      </p>
      <p>✅ You are authenticated. Session cookie is valid.</p>
      <ul style={{ marginTop: "1rem" }}>
        <li>
          <a href="/desk/vault">Go to Vault (requires vault password)</a>
        </li>
      </ul>
      <form action="/api/auth/logout" method="POST" style={{ marginTop: "2rem" }}>
        <button type="submit" style={{ padding: "0.5rem 1rem" }}>
          Log out
        </button>
      </form>
    </main>
  );
}
