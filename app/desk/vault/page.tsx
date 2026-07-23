"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function VaultPage() {
  const router = useRouter();
  const [vaultPassword, setVaultPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/vault/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vaultPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Incorrect password");
        setLoading(false);
        return;
      }

      router.push("/desk/vault/unlocked");
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "monospace" }}>
      <h1>DeskSide — Vault Entrance</h1>
      <p style={{ color: "#666", marginBottom: "1rem" }}>
        [Unstyled test page — Phase 2 verification only]
      </p>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: "1rem" }}>
          <label htmlFor="vaultPassword">
            Enter Vault Passphrase:
            <br />
            <input
              id="vaultPassword"
              type="password"
              value={vaultPassword}
              onChange={(e) => setVaultPassword(e.target.value)}
              required
              autoComplete="current-password"
              style={{ marginTop: "0.5rem", padding: "0.5rem", width: "300px" }}
            />
          </label>
        </div>
        {error && (
          <p style={{ color: "red", marginBottom: "1rem" }}>{error}</p>
        )}
        <button
          type="submit"
          disabled={loading}
          style={{ padding: "0.5rem 1rem", cursor: "pointer" }}
        >
          {loading ? "Unlocking Safe…" : "Unlock Safe"}
        </button>
      </form>
    </main>
  );
}
