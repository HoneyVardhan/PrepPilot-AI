import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { getSupabaseAdminEnv, getSupabaseEnv } from "@/lib/env";
import type { Profile } from "@/types/database";

export async function createServerSupabaseClient() {
  const { url, anonKey, isConfigured } = getSupabaseEnv();
  if (!isConfigured || !url || !anonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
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
          // Called from a Server Component where setting cookies is ignored
        }
      },
    },
  });
}

/**
 * Server-only admin client using service role key. Never import in client components.
 */
export function createServiceRoleClient() {
  if (typeof window !== "undefined") {
    throw new Error("Service role client must never be instantiated in browser code.");
  }
  const { url, serviceRoleKey, isConfigured } = getSupabaseAdminEnv();
  if (!isConfigured || !url || !serviceRoleKey) {
    return null;
  }
  return createSupabaseJsClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function getAuthContext(): Promise<{
  supabaseConfigured: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      supabaseConfigured: false,
      userId: null,
      email: null,
      profile: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabaseConfigured: true,
      userId: null,
      email: null,
      profile: null,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return {
    supabaseConfigured: true,
    userId: user.id,
    email: user.email ?? null,
    profile: (profile as Profile | null) ?? null,
  };
}
