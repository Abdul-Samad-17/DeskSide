import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "session";
const VAULT_COOKIE_NAME = "vaultToken";

// Get secret key encoded as Uint8Array for jose
function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET environment variable is missing");
  }
  return new TextEncoder().encode(secret);
}

// Cookie Options Baseline (httpOnly: true, secure: prod, sameSite: lax)
const getCookieOptions = (maxAgeSeconds: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: maxAgeSeconds,
});

// ============================================================================
// Main Site Session (30 Days Expiry)
// ============================================================================

export async function createSessionCookie(): Promise<string> {
  const secretKey = getSecretKey();
  const token = await new SignJWT({ authenticated: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secretKey);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, getCookieOptions(30 * 24 * 60 * 60));
  return token;
}

export async function getSession(): Promise<{ authenticated: boolean } | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const secretKey = getSecretKey();
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
    });

    if (payload.authenticated === true) {
      return { authenticated: true };
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(VAULT_COOKIE_NAME);
}

// ============================================================================
// Short-Lived Vault Token (10 Minutes Expiry)
// ============================================================================

export async function createVaultTokenCookie(): Promise<string> {
  const secretKey = getSecretKey();
  const token = await new SignJWT({ vaultUnlocked: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(secretKey);

  const cookieStore = await cookies();
  cookieStore.set(VAULT_COOKIE_NAME, token, getCookieOptions(10 * 60));
  return token;
}

export async function getVaultToken(): Promise<{ vaultUnlocked: boolean } | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(VAULT_COOKIE_NAME)?.value;
    if (!token) return null;

    const secretKey = getSecretKey();
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
    });

    if (payload.vaultUnlocked === true) {
      return { vaultUnlocked: true };
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearVaultTokenCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(VAULT_COOKIE_NAME);
}
