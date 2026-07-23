import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSession, createVaultTokenCookie } from "@/lib/session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    // 1. Require active site-level session first
    const session = await getSession();
    if (!session || !session.authenticated) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Rate Limiting Check (5 attempts per 15 mins per IP specifically for vault unlock)
    const clientIp = getClientIp(req);
    const rateLimit = checkRateLimit(clientIp, "vault");

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429 }
      );
    }

    // 3. Parse payload
    const body = await req.json().catch(() => ({}));
    const { vaultPassword } = body;

    if (!vaultPassword || typeof vaultPassword !== "string") {
      return NextResponse.json(
        { error: "Incorrect password" },
        { status: 401 }
      );
    }

    // 4. Verify vault password hash
    const rawHash = process.env.VAULT_PASSWORD_HASH;
    if (!rawHash) {
      console.error("VAULT_PASSWORD_HASH missing from environment variables");
      return NextResponse.json(
        { error: "Incorrect password" },
        { status: 401 }
      );
    }

    const vaultHash = rawHash.trim().replace(/^['"]|['"]$/g, "");
    const match = await bcrypt.compare(vaultPassword, vaultHash);
    if (!match) {
      return NextResponse.json(
        { error: "Incorrect password" },
        { status: 401 }
      );
    }

    // 5. Create short-lived 10-minute vault token cookie (httpOnly, secure, sameSite: lax)
    await createVaultTokenCookie();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Vault unlock endpoint error:", error);
    return NextResponse.json(
      { error: "Incorrect password" },
      { status: 401 }
    );
  }
}
