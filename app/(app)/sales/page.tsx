import type { Metadata } from "next";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";

export const metadata: Metadata = { title: "Sales" };

const STATUS_TONE: Record<string, BadgeTone> = {
  completed: "success",
  cancelled: "danger",
  refunded: "warning",
  partially_refunded: "warning",
};

const RANGES = [
  { value: "1", label: "Last 24 hours" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "all", label: "All time" },
] as const;

interface SaleRow {
  id: string;
  invoice_number: string;
  total_paise: number | string;
  paid_paise: number | string;
  due_paise: number | string;
  status: string;
  created_at: string;
  customers: { name: string } | null;
}

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; range?: string }>;
}) {
  const params = await searchParams;
  const context = await requireBusiness({ permission: "sales:view" });
  const supabase = await createClient();

  const status = ["completed", "cancelled", "refunded", "partially_refunded"].includes(params.status ?? "")
    ? params.status
    : "all";
  const range = ["1", "7", "30"].includes(params.range ?? "") ? params.range : "all";

  let query = supabase
    .from("sales")
    .select("id, invoice_number, total_paise, paid_paise, due_paise, status, created_at, customers(name)")
    .eq("business_id", context.business.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (status !== "all") query = query.eq("status", status);
  if (range !== "all") {
    const days = Number(range);
    query = query.gte("created_at", new Date(Date.now() - days * 86_400_000).toISOString());
  }

  const { data, error } = await query;
  const rows = (data ?? []) as unknown as SaleRow[];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Sales"
        description="Every bill, refund and cancellation - newest first."
        actions={
          <Link href="/billing" className={buttonStyles({ size: "sm" })}>
            <ReceiptText className="size-4" aria-hidden="true" />
            New sale
          </Link>
        }
      />

      <form method="get" className="mb-5 flex flex-wrap items-center gap-2">
        <Select name="status" defaultValue={status} aria-label="Filter by status" className="w-auto">
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="partially_refunded">Partially refunded</option>
          <option value="refunded">Refunded</option>
        </Select>
        <Select name="range" defaultValue={range} aria-label="Filter by date" className="w-auto">
          {RANGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonStyles({ variant: "secondary" })}>
          Apply
        </button>
      </form>

      {error ? (
        <EmptyState icon={<ReceiptText />} title="Could not load sales" description="Refresh the page or sign in again." />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<ReceiptText />}
          title="No sales in this range"
          description="Create a bill and it will appear here with its full history."
          action={
            <Link href="/billing" className={buttonStyles({ size: "sm" })}>
              Create a bill
            </Link>
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-ink-600">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <caption className="sr-only">Sales</caption>
                <thead className="bg-ink-850 text-xs uppercase tracking-wider text-mist-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Invoice</th>
                    <th scope="col" className="px-4 py-3 font-medium">Date</th>
                    <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                    <th scope="col" className="px-4 py-3 font-medium">Total</th>
                    <th scope="col" className="px-4 py-3 font-medium">Due</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-700 bg-ink-900/40">
                  {rows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-ink-850/70">
                      <td className="px-4 py-3">
                        <Link href={`/sales/${row.id}`} className="font-medium text-mist-100 hover:text-electric-300">
                          {row.invoice_number}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-mist-400">
                        {formatDate(row.created_at, { dateStyle: "medium", timeStyle: "short" })}
                      </td>
                      <td className="px-4 py-3 text-mist-300">{row.customers?.name ?? "Walk-in"}</td>
                      <td className="px-4 py-3 text-mist-200">{formatINR(Number(row.total_paise))}</td>
                      <td className="px-4 py-3">
                        {Number(row.due_paise) > 0 ? (
                          <span className="text-warning-400">{formatINR(Number(row.due_paise))}</span>
                        ) : (
                          <span className="text-mist-500">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[row.status] ?? "neutral"}>
                          {row.status.replaceAll("_", " ")}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-3 text-xs text-mist-500">
            Showing up to 100 bills. Use the filters to narrow the list.
          </p>
        </>
      )}
    </div>
  );
}
