import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  /*
   * Run on every page except static assets. API routes get their own
   * authorization inside each handler - middleware is a first gate, not the
   * only check.
   */
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)"],
};
