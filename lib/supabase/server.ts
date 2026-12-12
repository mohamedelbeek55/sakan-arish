
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

/**
 * Get and validate Supabase environment variables.
 */
function getSupabaseConfig() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)"
    );
  }

  return { supabaseUrl, supabaseKey };
}

/**
 * Cookie-free public Supabase client.
 * Used for read-only public pages and RPCs.
 * Allows Next.js caching without accessing cookies.
 */
export function createPublicClient() {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig();

  return createSupabaseClient(supabaseUrl, supabaseKey);
}

/**
 * Cookie-based Supabase client.
 * Used for authenticated server operations.
 */
export async function createClient() {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig();
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Components cannot modify cookies.
          // Middleware handles session refresh.
        }
      },
    },
  });
}
