import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requiredEnv } from "./http.js";

export function createServerSupabase(): SupabaseClient {
  return createClient(
    requiredEnv("SUPABASE_URL", "VITE_SUPABASE_URL"),
    requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
