import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    // 1. Rate Limiting Check (5 attempts per 15 minutes per IP)
    const clientIp = getClientIp(req);
    const rateLimit = checkRateLimit(clientIp, "login");

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429 }
      );
    }

    // 2. Parse payload
    const body = await req.json().catch(() => ({}));
    const { password } = body;

    if (!password || typeof password !== "string") {
      return NextResponse.json(
        { error: "Incorrect password" },
        { status: 401 }
      );
    }

    // 3. Verify main site password hash
    const rawHash = process.env.MAIN_PASSWORD_HASH;
    if (!rawHash) {
      console.error("MAIN_PASSWORD_HASH missing from environment variables");
      return NextResponse.json(
        { error: "Incorrect password" },
        { status: 401 }
      );
    }

    const mainHash = rawHash.trim().replace(/^['"]|['"]$/g, "");
    const match = await bcrypt.compare(password, mainHash);

    if (!match) {
      return NextResponse.json(
        { error: "Incorrect password" },
        { status: 401 }
      );
    }

    // 4. Create signed 30-day session cookie (httpOnly, secure, sameSite: lax)
    await createSessionCookie();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Login endpoint error:", error);
    return NextResponse.json(
      { error: "Incorrect password" },
      { status: 401 }
    );
  }
}
