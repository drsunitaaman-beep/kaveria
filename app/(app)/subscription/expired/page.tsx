import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { getAuthUser, getBusinessContext } from "@/lib/auth";
import { redirect } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Subscription expired" };

export default async function SubscriptionExpiredPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  const context = await getBusinessContext();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-warning-500/30 bg-warning-500/10 text-warning-400">
        <Lock className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          Your trial or subscription has ended
        </h1>
        <p className="text-sm text-mist-400">
          Paid features are locked, but nothing was deleted. Every product, bill, customer and
          report is preserved - renew your plan and your workspace reopens exactly as it was.
        </p>
      </div>

      <Alert tone="info" title="Your data is safe">
        No business data is removed automatically when a trial expires. You can still sign in,
        read this page and export your data.
      </Alert>

      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/subscription" className={buttonStyles()}>
          View plans and renew
        </Link>
        <Link href="/contact" className={buttonStyles({ variant: "secondary" })}>
          Contact support
        </Link>
      </div>

      {context ? (
        <p className="text-xs text-mist-500">
          Workspace: {context.business.name} · {context.entitlement.reason}
        </p>
      ) : null}
    </div>
  );
}
