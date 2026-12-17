import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthUser, getBusinessContext, getMemberships } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { NAV_GROUPS, type NavGroupForClient } from "@/components/app/nav-config";
import { MobileNav, SidebarNav } from "@/components/app/sidebar-nav";
import { BusinessSwitcher } from "@/components/app/business-switcher";
import { UserMenu } from "@/components/app/user-menu";
import { Logo } from "@/components/ui/logo";
import { Badge } from "@/components/ui/badge";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const context = await getBusinessContext();
  const memberships = context ? await getMemberships() : [];

  const groups: NavGroupForClient[] = context
    ? NAV_GROUPS.map((group) => ({
        title: group.title,
        items: group.items
          .filter((item) => can(context.membership.role, item.permission))
          .map((item) => ({ href: item.href, label: item.label, icon: item.icon })),
      })).filter((group) => group.items.length > 0)
    : [];

  const planLabel = context?.subscription?.plan_id?.toUpperCase() ?? "TRIAL";
  const entitlement = context?.entitlement;

  return (
    <div className="flex min-h-dvh bg-ink-950">
      {context ? (
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-ink-600/60 bg-ink-900/50 lg:flex">
          <div className="flex h-14 items-center border-b border-ink-600/60 px-4">
            <Logo />
          </div>
          <SidebarNav groups={groups} />
          <div className="border-t border-ink-600/60 p-3">
            <Link
              href="/subscription"
              className="block rounded-lg border border-ink-600 bg-ink-850 p-3 transition-colors hover:border-electric-500/30"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-widest text-mist-500">Plan</span>
                <Badge
                  tone={
                    entitlement?.status === "active"
                      ? "success"
                      : entitlement?.status === "trial"
                        ? "brand"
                        : "warning"
                  }
                >
                  {planLabel}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs text-mist-400">
                {entitlement?.status === "trial"
                  ? `${entitlement.trialDaysLeft} day${entitlement.trialDaysLeft === 1 ? "" : "s"} of trial left`
                  : entitlement?.hasAccess
                    ? "Subscription active"
                    : "Action needed"}
              </p>
            </Link>
          </div>
        </aside>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-ink-600/60 bg-ink-950/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="lg:hidden">
              {context ? <MobileNav groups={groups} /> : <Logo compact />}
            </div>
            {context ? (
              <BusinessSwitcher
                businesses={memberships.map((membership) => ({
                  id: membership.businessId,
                  name: membership.businessName,
                  role: membership.role,
                }))}
                currentId={context.business.id}
              />
            ) : (
              <span className="text-sm font-medium text-mist-300">Set up your business</span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {entitlement && !entitlement.hasAccess ? (
              <Link href="/subscription">
                <Badge tone="warning" className="hidden sm:inline-flex">
                  Subscription needed
                </Badge>
              </Link>
            ) : null}
            <UserMenu email={context?.user.email ?? user.email ?? "account"} />
          </div>
        </header>

        {entitlement && !entitlement.hasAccess ? (
          <div className="border-b border-warning-500/20 bg-warning-500/8 px-4 py-2 text-center text-xs text-warning-400 sm:px-6">
            {entitlement.reason}{" "}
            <Link href="/subscription" className="font-medium underline">
              View plans
            </Link>
          </div>
        ) : null}

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
