import type { Metadata } from "next";
import { KeyRound, LogOut, ScrollText } from "lucide-react";
import { requireUser, getBusinessContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { signOutEverywhereAction } from "@/app/(app)/settings/actions";
import { PageHeader } from "@/components/app/page-header";
import { ChangePasswordForm } from "@/components/app/settings-forms";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Security settings" };

export default async function SecuritySettingsPage() {
  const user = await requireUser();
  const context = await getBusinessContext();
  const supabase = await createClient();

  let auditLogs: { id: string; action: string; entity_type: string | null; created_at: string; actor_id: string | null }[] = [];
  const canViewAudit = context && can(context.membership.role, "audit:view");

  if (context && canViewAudit) {
    const { data } = await supabase
      .from("audit_logs")
      .select("id, action, entity_type, created_at, actor_id")
      .eq("business_id", context.business.id)
      .order("created_at", { ascending: false })
      .limit(30);
    auditLogs = (data ?? []) as typeof auditLogs;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Security" description="Password, sessions and activity for your account." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="size-4 text-mist-500" aria-hidden="true" />
            Change password
          </CardTitle>
          <CardDescription>
            Your password is stored hashed by the authentication provider - KAVERIA never sees or logs it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm email={user.email ?? ""} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogOut className="size-4 text-mist-500" aria-hidden="true" />
            Sessions
          </CardTitle>
          <CardDescription>
            Signing out everywhere revokes all sessions on all devices, including this one.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={signOutEverywhereAction}>
            <Button type="submit" variant="danger">
              Sign out of all devices
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="size-4 text-mist-500" aria-hidden="true" />
            Recent activity
          </CardTitle>
          <CardDescription>
            Important actions in this business, recorded automatically. Visible to owners and managers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!context ? (
            <p className="text-sm text-mist-400">Select a business to see activity.</p>
          ) : !canViewAudit ? (
            <p className="text-sm text-mist-400">Your role cannot view the audit trail.</p>
          ) : auditLogs.length === 0 ? (
            <p className="text-sm text-mist-400">No recorded activity yet.</p>
          ) : (
            <ul className="divide-y divide-ink-700">
              {auditLogs.map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-mist-300">
                    {log.action.replaceAll("_", " ").replaceAll(".", " · ")}
                    {log.actor_id === user.id ? <span className="ml-1.5 text-xs text-electric-400">(you)</span> : null}
                  </span>
                  <span className="shrink-0 text-xs text-mist-500">
                    {formatDate(log.created_at, { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Alert tone="info" title="Good security habits">
        Use a unique password, never share your login, and sign out on shared devices. Staff should
        have their own accounts - KAVERIA records who did what.
      </Alert>
    </div>
  );
}
