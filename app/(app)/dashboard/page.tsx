import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardList,
  IndianRupee,
  Package,
  ReceiptText,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDashboardSummary } from "@/lib/data/dashboard";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { SalesChart } from "@/components/app/sales-chart";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

const SALE_STATUS_TONE: Record<string, BadgeTone> = {
  completed: "success",
  cancelled: "danger",
  refunded: "warning",
  partially_refunded: "warning",
};

export default async function DashboardPage() {
  const context = await requireBusiness({ permission: "business:view" });
  const supabase = await createClient();
  const summary = await getDashboardSummary(supabase, context.business.id);

  const hasChartData = summary.daily_series.some((point) => point.total_paise > 0);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Dashboard"
        description={`${context.business.name} · ${context.entitlement.reason}`}
        actions={
          <>
            {can(context.membership.role, "sales:create") ? (
              <Link href="/billing" className={buttonStyles({ size: "sm" })}>
                <ReceiptText className="size-4" aria-hidden="true" />
                New sale
              </Link>
            ) : null}
            {can(context.membership.role, "inventory:create") ? (
              <Link href="/inventory/new" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                <Package className="size-4" aria-hidden="true" />
                Add product
              </Link>
            ) : null}
          </>
        }
      />

      {summary.low_stock_count > 0 ? (
        <Alert tone="warning" className="mb-5" title="Low stock needs attention">
          <p>
            {summary.low_stock_count} product{summary.low_stock_count === 1 ? " is" : "s are"} at or
            below the low-stock threshold.{" "}
            <Link href="/inventory?filter=low_stock" className="font-medium underline">
              Review inventory
            </Link>
          </p>
        </Alert>
      ) : null}

      <section aria-label="Key figures" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's sales"
          value={formatINR(summary.today_sales_paise, { compact: true })}
          hint={`${summary.today_sales_count} bill${summary.today_sales_count === 1 ? "" : "s"} today`}
          icon={IndianRupee}
          tone="brand"
          href="/sales"
        />
        <StatCard
          label="This month"
          value={formatINR(summary.month_sales_paise, { compact: true })}
          hint="Completed sales revenue"
          icon={TrendingUp}
          href="/reports"
        />
        <StatCard
          label="Outstanding from customers"
          value={formatINR(summary.outstanding_paise, { compact: true })}
          hint="Credit balances to collect"
          icon={Wallet}
          tone={summary.outstanding_paise > 0 ? "warning" : "default"}
          href="/customers"
        />
        <StatCard
          label="Total revenue"
          value={formatINR(summary.total_revenue_paise, { compact: true })}
          hint="All time, net of refunds"
          icon={BarChart3}
          href="/reports"
        />
        <StatCard
          label="Products"
          value={String(summary.product_count)}
          hint={`${summary.low_stock_count} low on stock`}
          icon={Boxes}
          href="/inventory"
        />
        <StatCard
          label="Pending orders"
          value={String(summary.pending_orders)}
          hint="Waiting, preparing or ready"
          icon={ClipboardList}
          href="/orders"
        />
        <StatCard
          label="Customers"
          value={String(summary.customer_count)}
          icon={Users}
          href="/customers"
        />
        <StatCard
          label="Low stock"
          value={String(summary.low_stock_count)}
          tone={summary.low_stock_count > 0 ? "warning" : "success"}
          icon={AlertTriangle}
          href="/inventory?filter=low_stock"
        />
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section
          aria-labelledby="sales-chart-title"
          className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 id="sales-chart-title" className="font-display text-sm font-semibold text-mist-100">
                Sales performance
              </h2>
              <p className="text-xs text-mist-500">Last 7 days · completed bills</p>
            </div>
            <Link href="/reports" className={buttonStyles({ variant: "ghost", size: "sm" })}>
              Reports
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {hasChartData ? (
            <SalesChart data={summary.daily_series} />
          ) : (
            <EmptyState
              icon={<BarChart3 />}
              title="No sales yet"
              description="Your chart appears here after your first completed sale."
              action={
                can(context.membership.role, "sales:create") ? (
                  <Link href="/billing" className={buttonStyles({ size: "sm" })}>
                    Create your first bill
                  </Link>
                ) : undefined
              }
            />
          )}
        </section>

        <section
          aria-labelledby="recent-sales-title"
          className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-sales-title" className="font-display text-sm font-semibold text-mist-100">
              Recent transactions
            </h2>
            <Link href="/sales" className="text-xs text-electric-300 hover:underline">
              View all
            </Link>
          </div>
          {summary.recent_sales.length === 0 ? (
            <EmptyState
              icon={<ReceiptText />}
              title="No transactions yet"
              description="Bills you create will appear here."
            />
          ) : (
            <ul className="divide-y divide-ink-700">
              {summary.recent_sales.map((sale) => (
                <li key={sale.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-mist-200">
                      {sale.invoice_number}
                    </p>
                    <p className="text-xs text-mist-500">{formatDate(sale.created_at, { dateStyle: "medium", timeStyle: "short" })}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-medium text-mist-100">
                      {formatINR(sale.total_paise)}
                    </span>
                    <Badge tone={SALE_STATUS_TONE[sale.status] ?? "neutral"}>
                      {sale.status.replaceAll("_", " ")}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
