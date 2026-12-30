import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const sessionCacheHeaders = ["cache-control", "expires", "pragma"] as const;

function copySessionCookiesAndHeaders(
  source: NextResponse,
  destination: NextResponse,
): void {
  for (const cookie of source.cookies.getAll()) {
    destination.cookies.set(cookie);
  }

  for (const name of sessionCacheHeaders) {
    const value = source.headers.get(name);
    if (value) destination.headers.set(name, value);
  }
}

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !publishableKey) {
    throw new Error("Supabase URL and publishable key are required.");
  }

  let supabaseResponse = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }

        Object.entries(headers).forEach(([name, value]) => {
          supabaseResponse.headers.set(name, value);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const isDeskRoute =
    request.nextUrl.pathname === "/desk" ||
    request.nextUrl.pathname.startsWith("/desk/");

  if (isDeskRoute && (error || !claims?.sub)) {
    const redirectResponse = NextResponse.redirect(new URL("/sign-in", request.url));
    copySessionCookiesAndHeaders(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  return supabaseResponse;
}
