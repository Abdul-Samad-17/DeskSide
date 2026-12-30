import { NextResponse, type NextRequest } from "next/server";
import { getSafeNextPath } from "@/lib/auth/redirect-path";
import { getSupabaseAuthServerClient } from "@/lib/supabase/server";

function signInFailure(request: NextRequest) {
  const signInUrl = new URL("/sign-in", request.url);
  signInUrl.searchParams.set("error", "oauth");
  return NextResponse.redirect(signInUrl);
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return signInFailure(request);

  try {
    const supabase = await getSupabaseAuthServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return signInFailure(request);

    const nextPath = getSafeNextPath(
      request.nextUrl.searchParams.get("next"),
    );
    return NextResponse.redirect(new URL(nextPath, request.url));
  } catch {
    return signInFailure(request);
  }
}
