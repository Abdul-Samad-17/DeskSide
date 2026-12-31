import { NextResponse, type NextRequest } from "next/server";
import { getSafeNextPath } from "@/lib/auth/redirect-path";
import { getSupabaseAuthServerClient } from "@/lib/supabase/server";

// A relative Location keeps the visitor on the host they used (localhost, LAN address or domain).
// Only ever pass a fixed path or the result of getSafeNextPath.
function redirectTo(path: string) {
  return new NextResponse(null, { status: 307, headers: { Location: path } });
}

const signInFailure = () => redirectTo("/sign-in?error=oauth");

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return signInFailure();

  try {
    const supabase = await getSupabaseAuthServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return signInFailure();

    const nextPath = getSafeNextPath(
      request.nextUrl.searchParams.get("next"),
    );
    return redirectTo(nextPath);
  } catch {
    return signInFailure();
  }
}
