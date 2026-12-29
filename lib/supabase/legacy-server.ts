import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client initialized with the Service Role Key.
 * Bypasses RLS by design for server-side API routes & Server Actions after authentication checks.
 * NEVER import this file into client-side components ("use client").
 */
export function getSupabaseServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
