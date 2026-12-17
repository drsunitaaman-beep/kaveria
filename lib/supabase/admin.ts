import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { publicEnv, requireServerEnv } from "@/lib/env";

/**
 * Service-role client - bypasses Row Level Security.
 *
 * DANGER: only use it for operations that have already performed their own
 * authorization checks (webhooks, background jobs, admin tasks). Never use it
 * to serve a user request just because it is convenient. Never import this
 * file into client code.
 */
export function createAdminClient() {
  const serviceRoleKey = requireServerEnv("SUPABASE_SERVICE_ROLE_KEY");
  return createSupabaseClient(publicEnv.supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
