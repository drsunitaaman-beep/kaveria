/**
 * Environment configuration.
 *
 * Two variables are REQUIRED for the core product to run:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *
 * Everything else is optional and enables a specific integration.
 * Missing optional configuration must never crash the app - it shows an
 * honest "not configured" state instead. See .env.example.
 */

export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
} as const;

/** True when the Supabase project is configured (browser-safe check). */
export function isSupabaseConfigured(): boolean {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
}

/**
 * Server-only secrets. Never import this file into a client component -
 * `serverEnv` reads non-public variables.
 */
export const serverEnv = {
  get supabaseServiceRoleKey(): string | undefined {
    return process.env.SUPABASE_SERVICE_ROLE_KEY;
  },
  get aiApiKey(): string | undefined {
    return process.env.AI_API_KEY;
  },
  get aiProvider(): string | undefined {
    return process.env.AI_PROVIDER;
  },
  get aiModel(): string | undefined {
    return process.env.AI_MODEL;
  },
  get whatsappToken(): string | undefined {
    return process.env.WHATSAPP_ACCESS_TOKEN;
  },
  get whatsappVerifyToken(): string | undefined {
    return process.env.WHATSAPP_VERIFY_TOKEN;
  },
  get paymentProvider(): string | undefined {
    return process.env.PAYMENT_PROVIDER;
  },
} as const;

/** Throwing accessor for values a code path cannot work without. */
export function requireServerEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value;
}
