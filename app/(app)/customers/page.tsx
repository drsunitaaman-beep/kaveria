import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { sanitizeSearchTerm } from "@/lib/utils";
import { createCustomerAction } from "@/app/(app)/customers/actions";
import { PageHeader } from "@/components/app/page-header";
import { CustomerForm } from "@/components/app/customer-forms";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const context = await requireBusiness({ permission: "customers:view" });
  const supabase = await createClient();
  const term = sanitizeSearchTerm(q);

  let query = supabase
    .from("customers")
    .select("id, name, phone, email, outstanding_balance_paise, is_archived")
    .eq("business_id", context.business.id)
    .eq("is_archived", false)
    .order("name")
    .limit(100);
  if (term) query = query.or(`name.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%`);

  const { data: customers } = await query;
  const rows = (customers ?? []) as unknown as Array<{
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    outstanding_balance_paise: number;
  }>;

  const outstanding = rows.reduce((sum, row) => sum + Number(row.outstanding_balance_paise), 0);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Customers"
        description="Profiles, purchase history and outstanding balances."
        actions={
          can(context.membership.role, "customers:export") ? (
            <Link href="/customers/export" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              Export CSV
            </Link>
          ) : null
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Customer list" className="space-y-4">
          <form method="get" role="search" className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist-500" aria-hidden="true" />
            <Input name="q" defaultValue={q} placeholder="Search by name, phone or email..." aria-label="Search customers" className="pl-9" />
          </form>

          {rows.length === 0 ? (
            <EmptyState
              icon={<Users />}
              title={term ? "No customers match" : "No customers yet"}
              description={
                term
                  ? "Try another name, phone or email."
                  : "Add customers to track credit, payments and purchase history."
              }
            />
          ) : (
            <>
              <div className="overflow-hidden rounded-[var(--radius-card)] border border-ink-600">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Customers</caption>
                  <thead className="bg-ink-850 text-xs uppercase tracking-wider text-mist-500">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                      <th scope="col" className="px-4 py-3 font-medium">Contact</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Outstanding</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-700 bg-ink-900/40">
                    {rows.map((row) => (
                      <tr key={row.id} className="hover:bg-ink-850/70">
                        <td className="px-4 py-3">
                          <Link href={`/customers/${row.id}`} className="font-medium text-mist-100 hover:text-electric-300">
                            {row.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-mist-400">
                          {row.phone ?? row.email ?? "-"}
                        </td>
                        <td className={`px-4 py-3 text-right ${Number(row.outstanding_balance_paise) > 0 ? "font-medium text-warning-400" : "text-mist-500"}`}>
                          {formatINR(Number(row.outstanding_balance_paise))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-mist-500">
                {rows.length} customer{rows.length === 1 ? "" : "s"} shown ·{" "}
                {formatINR(outstanding)} outstanding in this list
              </p>
            </>
          )}
        </section>

        <section aria-labelledby="add-customer" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
          <h2 id="add-customer" className="mb-1 flex items-center gap-2 font-display text-sm font-semibold text-mist-100">
            <Plus className="size-4 text-mist-500" aria-hidden="true" />
            Add a customer
          </h2>
          <p className="mb-4 text-xs text-mist-500">
            Only name is required. Collect only what you need.
          </p>
          {can(context.membership.role, "customers:manage") ? (
            <CustomerForm action={createCustomerAction} submitLabel="Create customer" />
          ) : (
            <p className="text-sm text-mist-400">Your role cannot add customers.</p>
          )}
        </section>
      </div>
    </div>
  );
}
