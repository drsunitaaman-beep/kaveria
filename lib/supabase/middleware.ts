import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

/**
 * Refreshes the Supabase session on every request and protects private
 * routes. Runs in middleware.ts.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    // Without a configured project we cannot authenticate anyone.
    // Private pages handle this by showing a setup notice; here we only
    // make sure nothing pretends a session exists.
    return response;
  }

  const supabase = createServerClient(
    publicEnv.supabaseUrl,
    publicEnv.supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // IMPORTANT: getUser() validates the JWT with the auth server.
  // Do not trust getSession() alone in server code.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPrivateRoute =
    path.startsWith("/dashboard") ||
    path.startsWith("/inventory") ||
    path.startsWith("/billing") ||
    path.startsWith("/sales") ||
    path.startsWith("/customers") ||
    path.startsWith("/orders") ||
    path.startsWith("/suppliers") ||
    path.startsWith("/expenses") ||
    path.startsWith("/payments") ||
    path.startsWith("/reports") ||
    path.startsWith("/staff") ||
    path.startsWith("/tasks") ||
    path.startsWith("/assistant") ||
    path.startsWith("/notifications") ||
    path.startsWith("/subscription") ||
    path.startsWith("/settings");

  if (isPrivateRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  // Signed-in users do not need the login/register pages.
  if (user && (path === "/login" || path === "/register")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
