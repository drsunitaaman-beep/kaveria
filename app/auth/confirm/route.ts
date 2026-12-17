import { NextResponse, after, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { welcomeEmail } from "@/lib/email-templates";

/**
 * Email confirmation / magic link handler using token_hash.
 * Configure your Supabase email templates to point here, for example:
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextRaw = searchParams.get("next") ?? "/dashboard";
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/dashboard";

  if (tokenHash && type && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      // Welcome email after a successful signup confirmation (not recovery).
      const email = data.user?.email;
      if ((type === "email" || type === "signup") && email && isEmailConfigured()) {
        const name = (data.user?.user_metadata?.full_name as string | undefined) ?? null;
        after(async () => {
          await sendEmail({
            to: email,
            ...welcomeEmail({ name, appUrl: publicEnv.appUrl }),
          });
        });
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_link_invalid`);
}
