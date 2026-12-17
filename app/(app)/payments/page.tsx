import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";

export const metadata: Metadata = { title: "Payments" };

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ direction?: string }>;
}) {
  const { direction = "all" } = await searchParams;
  const context = await requireBusiness({ permission: "payments:view" });
  const supabase = await createClient();

  let query = supabase
    .from("payments")
    .select("id, direction, method, amount_paise, reference, paid_at, customers(name), suppliers(name)")
    .eq("business_id", context.business.id)
    .order("paid_at", { ascending: false })
    .limit(200);

  if (direction === "received" || direction === "paid") {
    query = query.eq("direction", direction);
  }

  const { data } = await query;
  const rows = (data ?? []) as unknown as Array<{
    id: string;
    direction: string;
    method: string;
    amount_paise: number;
    reference: string | null;
    paid_at: string;
    customers: { name: string } | null;
    suppliers: { name: string } | null;
  }>;

  const received = rows
    .filter((row) => row.direction === "received")
    .reduce((sum, row) => sum + Number(row.amount_paise), 0);
  const paid = rows
    .filter((row) => row.direction === "paid")
    .reduce((sum, row) => sum + Number(row.amount_paise), 0);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Payments"
        description="Money in and out - customer settlements, supplier payments and expense payments."
        actions={
          <Link href="/customers" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            Record a customer payment
          </Link>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Received (latest 200)" value={formatINR(received)} icon={CreditCard} tone="success" />
        <StatCard label="Paid out (latest 200)" value={formatINR(paid)} icon={CreditCard} tone="warning" />
        <StatCard label="Net" value={formatINR(received - paid)} icon={CreditCard} tone="brand" />
      </div>

      <form method="get" className="mb-4 flex items-center gap-2">
        <Select name="direction" defaultValue={direction} aria-label="Filter payments" className="w-auto">
          <option value="all">All payments</option>
          <option value="received">Received</option>
          <option value="paid">Paid out</option>
        </Select>
        <button type="submit" className={buttonStyles({ variant: "secondary" })}>
          Apply
        </button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={<CreditCard />}
          title="No payments recorded"
          description="Customer settlements, supplier payments and paid expenses appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-ink-600">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <caption className="sr-only">Payments ledger</caption>
              <thead className="bg-ink-850 text-xs uppercase tracking-wider text-mist-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Date</th>
                  <th scope="col" className="px-4 py-3 font-medium">Party</th>
                  <th scope="col" className="px-4 py-3 font-medium">Method</th>
                  <th scope="col" className="px-4 py-3 font-medium">Reference</th>
                  <th scope="col" className="px-4 py-3 font-medium">Direction</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-700 bg-ink-900/40">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-ink-850/70">
                    <td className="px-4 py-3 text-mist-400">
                      {formatDate(row.paid_at, { dateStyle: "medium", timeStyle: "short" })}
                    </td>
                    <td className="px-4 py-3 text-mist-200">
                      {row.customers?.name ?? row.suppliers?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3 capitalize text-mist-400">{row.method.replaceAll("_", " ")}</td>
                    <td className="px-4 py-3 text-mist-500">{row.reference ?? "-"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={row.direction === "received" ? "success" : "warning"}>
                        {row.direction === "received" ? "Received" : "Paid out"}
                      </Badge>
                    </td>
                    <td className={`px-4 py-3 text-right font-medium ${row.direction === "received" ? "text-success-400" : "text-warning-400"}`}>
                      {row.direction === "received" ? "+" : "-"}
                      {formatINR(Number(row.amount_paise))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
