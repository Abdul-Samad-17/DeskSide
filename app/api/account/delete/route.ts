import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { deleteAccount } from "@/features/account/delete";
import { hasFreshEmailCode } from "@/features/vault/wipe";
import { getSupabaseAuthServerClient } from "@/lib/supabase/server";

const refuse = (status: number, error: string) => NextResponse.json({ error }, { status });

/** The account to delete comes only from the signed-in session, never from the request. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) {
    return refuse(403, "Request refused.");
  }

  const client = await getSupabaseAuthServerClient();
  // getUser asks the auth server, so a revoked session is rejected; getClaims verifies the token.
  const [user, claims] = await Promise.all([client.auth.getUser(), client.auth.getClaims()]);
  const id = user.data.user?.id;
  if (!id || claims.data?.claims.sub !== id) return refuse(401, "Please sign in again.");
  if (!hasFreshEmailCode(claims.data.claims.amr, Date.now() / 1000)) {
    return refuse(403, "A fresh email code is required.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return refuse(500, "Account deletion is not configured.");

  try {
    await deleteAccount(createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }), id);
  } catch {
    return refuse(500, "Deletion did not finish. Request a new code and try again.");
  }
  return NextResponse.json({ deleted: true });
}
