import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { can, isRole, type Permission, type Role } from "@/lib/permissions";
import {
  computeEntitlement,
  type Entitlement,
} from "@/lib/subscription";

/**
 * Server-side authentication and authorization helpers.
 *
 * Layered defence:
 *  1. RLS in the database isolates every business's rows.
 *  2. These helpers check membership, role and subscription state.
 *  3. Each server action re-checks before writing.
 */

export const BUSINESS_COOKIE = "kaveria_biz";

export interface MembershipSummary {
  membershipId: string;
  businessId: string;
  businessName: string;
  businessSlug: string;
  role: Role;
}

export interface SubscriptionRow {
  id: string;
  plan_id: "normal" | "pro" | "expert";
  status: "trialing" | "active" | "payment_pending" | "cancelled" | "expired";
  trial_ends_at: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export interface BusinessContext {
  user: Pick<User, "id" | "email">;
  business: { id: string; name: string; slug: string; currency: string };
  membership: { id: string; role: Role };
  subscription: SubscriptionRow | null;
  entitlement: Entitlement;
}

export function supabaseReady(): boolean {
  return isSupabaseConfigured();
}

/** The signed-in user, verified with the auth server - or null. */
export const getAuthUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** Use in private pages when Supabase is configured. */
export async function requireUser(): Promise<User> {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  return user;
}

/** All businesses this user belongs to (RLS limits rows to their own). */
export const getMemberships = cache(async (): Promise<MembershipSummary[]> => {
  const user = await getAuthUser();
  if (!user) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("business_members")
    .select("id, role, business_id, businesses ( id, name, slug )")
    .eq("user_id", user.id)
    .eq("status", "active");

  if (error) {
    console.error("[auth] failed to load memberships:", error.code);
    return [];
  }

  type Row = {
    id: string;
    role: string;
    business_id: string;
    businesses: { id: string; name: string; slug: string } | null;
  };

  return ((data ?? []) as unknown as Row[])
    .filter((row) => row.businesses && isRole(row.role))
    .map((row) => ({
      membershipId: row.id,
      businessId: row.business_id,
      businessName: row.businesses?.name ?? "Business",
      businessSlug: row.businesses?.slug ?? "",
      role: row.role as Role,
    }));
});

/**
 * Full context for the currently selected business:
 * user + business + role + subscription entitlement.
 * Returns null when the user has no business yet (onboarding).
 */
export const getBusinessContext = cache(async (): Promise<BusinessContext | null> => {
  const user = await getAuthUser();
  if (!user) return null;

  const memberships = await getMemberships();
  if (memberships.length === 0) return null;

  const cookieStore = await cookies();
  const selectedId = cookieStore.get(BUSINESS_COOKIE)?.value;
  const selected =
    memberships.find((membership) => membership.businessId === selectedId) ??
    memberships[0];
  if (!selected) return null;

  const supabase = await createClient();

  const [{ data: business }, { data: subscription }] = await Promise.all([
    supabase
      .from("businesses")
      .select("id, name, slug, currency")
      .eq("id", selected.businessId)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("id, plan_id, status, trial_ends_at, current_period_end, cancel_at_period_end")
      .eq("business_id", selected.businessId)
      .in("status", ["trialing", "active", "payment_pending", "cancelled"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!business) return null;

  const subscriptionRow = (subscription ?? null) as SubscriptionRow | null;
  const entitlement = computeEntitlement({
    trialEndsAt: subscriptionRow?.trial_ends_at ?? null,
    subscriptionStatus:
      subscriptionRow?.status === "trialing"
        ? "active" // trial is handled through trialEndsAt
        : subscriptionRow?.status === "expired"
          ? "expired"
          : (subscriptionRow?.status ?? null),
    currentPeriodEnd: subscriptionRow?.current_period_end ?? null,
    cancelAtPeriodEnd: subscriptionRow?.cancel_at_period_end ?? false,
  });

  return {
    user: { id: user.id, email: user.email },
    business: {
      id: business.id,
      name: business.name,
      slug: business.slug,
      currency: business.currency,
    },
    membership: { id: selected.membershipId, role: selected.role },
    subscription: subscriptionRow,
    entitlement,
  };
});

/**
 * Context for a private page. Redirects to onboarding when the user has no
 * business, to the expired page when the trial/subscription has ended and
 * the page requires paid access, and throws ForbiddenError when the role
 * lacks the permission.
 */
export async function requireBusiness(options?: {
  permission?: Permission;
  requirePaidAccess?: boolean;
}): Promise<BusinessContext> {
  const context = await getBusinessContext();
  if (!context) redirect("/onboarding");
  if (options?.requirePaidAccess && !context.entitlement.hasAccess) {
    redirect("/subscription/expired");
  }
  if (options?.permission && !can(context.membership.role, options.permission)) {
    forbidden();
  }
  return context;
}

/** For server actions: check permission without redirecting. */
export function hasPermission(
  context: BusinessContext | null,
  permission: Permission,
): boolean {
  return Boolean(context && can(context.membership.role, permission));
}

export type ActionContext =
  | { ok: true; context: BusinessContext }
  | { ok: false; message: string };

/**
 * Standard guard for server actions. Never trusts the client:
 * verifies session, business membership, subscription access and role.
 */
export async function actionContext(permission: Permission): Promise<ActionContext> {
  const context = await getBusinessContext();
  if (!context) redirect("/onboarding");
  if (!context.entitlement.hasAccess) {
    return {
      ok: false,
      message:
        "Your trial or subscription has ended. Choose a plan to keep using paid features - your data is safe.",
    };
  }
  if (!can(context.membership.role, permission)) {
    return { ok: false, message: "You do not have permission to do that." };
  }
  return { ok: true, context };
}
