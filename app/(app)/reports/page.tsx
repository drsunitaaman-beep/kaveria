import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Download, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { getSalesReport, reportRange } from "@/lib/data/reports";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { SalesChart } from "@/components/app/sales-chart";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const { days: daysParam } = await searchParams;
  const context = await requireBusiness({ permission: "reports:view" });
  const supabase = await createClient();
  const { days, from, to } = reportRange(daysParam);
  const report = await getSalesReport(supabase, context.business.id, from, to);

  const netPaise = report.gross_paise - report.refund_paise - report.expense_paise;
  const hasChartData = report.daily.some((point) => point.total_paise > 0);
  const canExport = can(context.membership.role, "reports:export");

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Reports"
        description={`Business performance for the last ${days} days.`}
        actions={
          canExport ? (
            <>
              <Link href={`/reports/export?days=${days}&type=daily`} className={buttonStyles({ variant: "secondary", size: "sm" })}>
                <Download className="size-3.5" aria-hidden="true" />
                Daily CSV
              </Link>
              <Link href={`/reports/export?days=${days}&type=products`} className={buttonStyles({ variant: "secondary", size: "sm" })}>
                <Download className="size-3.5" aria-hidden="true" />
                Products CSV
              </Link>
            </>
          ) : null
        }
      />

      <form method="get" className="mb-5 flex items-center gap-2">
        <Select name="days" defaultValue={String(days)} aria-label="Report range" className="w-auto">
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </Select>
        <button type="submit" className={buttonStyles({ variant: "secondary" })}>
          Apply
        </button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={formatINR(report.gross_paise, { compact: true })} hint={`${report.sales_count} completed bills`} icon={TrendingUp} tone="brand" />
        <StatCard label="Net after refunds & expenses" value={formatINR(netPaise, { compact: true })} hint="Revenue - refunds - expenses" icon={Wallet} tone={netPaise >= 0 ? "success" : "warning"} />
        <StatCard label="Expenses" value={formatINR(report.expense_paise, { compact: true })} hint="Recorded in this period" icon={TrendingDown} tone="warning" />
        <StatCard label="Outstanding from customers" value={formatINR(report.outstanding_paise, { compact: true })} hint="Current total, not period" icon={Wallet} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="report-chart" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
          <h2 id="report-chart" className="mb-1 font-display text-sm font-semibold text-mist-100">Daily revenue</h2>
          <p className="mb-4 text-xs text-mist-500">Completed sales per day · {days} days</p>
          {hasChartData ? (
            <SalesChart data={report.daily} />
          ) : (
            <EmptyState icon={<BarChart3 />} title="No sales in this period" description="Try a wider range or create a bill." />
          )}
        </section>

        <section aria-labelledby="top-products" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
          <h2 id="top-products" className="mb-1 font-display text-sm font-semibold text-mist-100">Best sellers</h2>
          <p className="mb-4 text-xs text-mist-500">By revenue in this period</p>
          {report.top_products.length === 0 ? (
            <EmptyState title="Nothing sold yet" description="Best sellers appear after your first sales." />
          ) : (
            <ol className="space-y-2.5">
              {report.top_products.map((product, index) => (
                <li key={`${product.product_name}-${index}`} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-ink-700 text-[10px] font-semibold text-mist-400">
                      {index + 1}
                    </span>
                    <span className="truncate text-mist-200">{product.product_name}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-mist-100">{formatINR(product.revenue_paise)}</span>
                    <span className="block text-[10px] text-mist-500">{product.quantity} sold</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <p className="mt-4 text-xs text-mist-500">
        Tax collected in this period: {formatINR(report.tax_paise)} · Discounts given:{" "}
        {formatINR(report.discount_paise)} · Refunds: {formatINR(report.refund_paise)}
      </p>
    </div>
  );
}
