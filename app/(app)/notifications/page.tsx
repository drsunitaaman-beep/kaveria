import type { Metadata } from "next";
import { Bell, BellOff, CheckCheck } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { markAllNotificationsReadAction } from "@/app/(app)/notifications/actions";
import { PageHeader } from "@/components/app/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Notifications" };

const TYPE_TONE: Record<string, BadgeTone> = {
  low_stock: "warning",
  order: "brand",
  payment: "success",
  subscription: "cyan",
  task: "neutral",
  security: "danger",
  system: "neutral",
};

export default async function NotificationsPage() {
  const context = await requireBusiness({ permission: "business:view" });
  const supabase = await createClient();

  const { data } = await supabase
    .from("notifications")
    .select("id, type, title, body, read_at, created_at")
    .eq("business_id", context.business.id)
    .eq("user_id", context.user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const rows = (data ?? []) as unknown as Array<{
    id: string;
    type: string;
    title: string;
    body: string | null;
    read_at: string | null;
    created_at: string;
  }>;
  const unread = rows.filter((row) => !row.read_at).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        description={unread > 0 ? `${unread} unread update${unread === 1 ? "" : "s"}.` : "You are all caught up."}
        actions={
          unread > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <Button type="submit" variant="secondary" size="sm">
                <CheckCheck className="size-3.5" aria-hidden="true" />
                Mark all read
              </Button>
            </form>
          ) : null
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<BellOff />}
          title="No notifications yet"
          description="Low stock, orders, payments and subscription reminders will appear here."
        />
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className={`rounded-xl border p-4 ${
                row.read_at ? "border-ink-600 bg-ink-900/40" : "border-electric-500/25 bg-electric-500/[0.04]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-ink-800 text-mist-400">
                    <Bell className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-mist-100">{row.title}</p>
                    {row.body ? <p className="mt-0.5 text-sm text-mist-400">{row.body}</p> : null}
                    <p className="mt-1 text-xs text-mist-500">
                      {formatDate(row.created_at, { dateStyle: "medium", timeStyle: "short" })}
                    </p>
                  </div>
                </div>
                <Badge tone={TYPE_TONE[row.type] ?? "neutral"}>{row.type.replaceAll("_", " ")}</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
