import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Truck } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { createSupplierAction } from "@/app/(app)/suppliers/actions";
import { PageHeader } from "@/components/app/page-header";
import { SupplierForm } from "@/components/app/supplier-forms";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Suppliers" };

interface BalanceRow {
  supplier_id: string;
  supplier_name: string;
  balance_paise: number;
}

export default async function SuppliersPage() {
  const context = await requireBusiness({ permission: "suppliers:view" });
  const supabase = await createClient();

  const [{ data: balances }, { data: suppliers }] = await Promise.all([
    supabase.rpc("supplier_balances", { p_business_id: context.business.id }),
    supabase
      .from("suppliers")
      .select("id, name, phone, contact_name")
      .eq("business_id", context.business.id)
      .eq("is_archived", false)
      .order("name")
      .limit(100),
  ]);

  const balanceMap = new Map(
    ((balances ?? []) as BalanceRow[]).map((row) => [row.supplier_id, Number(row.balance_paise)]),
  );
  const rows = (suppliers ?? []) as unknown as Array<{
    id: string;
    name: string;
    phone: string | null;
    contact_name: string | null;
  }>;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Suppliers" description="Who you buy from - balances, purchases and payments." />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Supplier list">
          {rows.length === 0 ? (
            <EmptyState
              icon={<Truck />}
              title="No suppliers yet"
              description="Add a supplier to track purchases, stock replenishment and what you owe."
            />
          ) : (
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-ink-600">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Suppliers</caption>
                <thead className="bg-ink-850 text-xs uppercase tracking-wider text-mist-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Supplier</th>
                    <th scope="col" className="px-4 py-3 font-medium">Contact</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-700 bg-ink-900/40">
                  {rows.map((row) => {
                    const balance = balanceMap.get(row.id) ?? 0;
                    return (
                      <tr key={row.id} className="hover:bg-ink-850/70">
                        <td className="px-4 py-3">
                          <Link href={`/suppliers/${row.id}`} className="font-medium text-mist-100 hover:text-electric-300">
                            {row.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-mist-400">
                          {row.contact_name ?? row.phone ?? "-"}
                        </td>
                        <td className={`px-4 py-3 text-right ${balance > 0 ? "font-medium text-warning-400" : "text-mist-500"}`}>
                          {formatINR(balance)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="add-supplier" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
          <h2 id="add-supplier" className="mb-1 flex items-center gap-2 font-display text-sm font-semibold text-mist-100">
            <Plus className="size-4 text-mist-500" aria-hidden="true" />
            Add a supplier
          </h2>
          <p className="mb-4 text-xs text-mist-500">Only the name is required.</p>
          {can(context.membership.role, "suppliers:manage") ? (
            <SupplierForm action={createSupplierAction} />
          ) : (
            <p className="text-sm text-mist-400">Your role cannot add suppliers.</p>
          )}
        </section>
      </div>
    </div>
  );
}
