import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { createExpenseAction, deleteExpenseAction } from "@/app/(app)/expenses/actions";
import { PageHeader } from "@/components/app/page-header";
import { DeleteExpenseButton, ExpenseForm } from "@/components/app/expense-forms";
import { StatCard } from "@/components/app/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const context = await requireBusiness({ permission: "expenses:view" });
  const supabase = await createClient();
  const businessId = context.business.id;

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [{ data: expenses }, { data: monthExpenses }, { data: categories }] = await Promise.all([
    supabase
      .from("expenses")
      .select("id, category_name, amount_paise, method, is_paid, reference, created_at")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("expenses")
      .select("amount_paise")
      .eq("business_id", businessId)
      .gte("created_at", monthStart.toISOString()),
    supabase.from("expense_categories").select("name").eq("business_id", businessId).order("name"),
  ]);

  const monthTotal = ((monthExpenses ?? []) as { amount_paise: number }[]).reduce(
    (sum, row) => sum + Number(row.amount_paise),
    0,
  );
  const rows = (expenses ?? []) as unknown as Array<{
    id: string;
    category_name: string;
    amount_paise: number;
    method: string;
    is_paid: boolean;
    reference: string | null;
    created_at: string;
  }>;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Expenses" description="Where the money goes - categorised and dated." />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="This month"
          value={formatINR(monthTotal)}
          hint="All expenses recorded this month"
          icon={Wallet}
          tone="warning"
        />
        <StatCard label="Recorded entries" value={String(rows.length)} hint="Latest 100 shown" icon={Wallet} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Expense list">
          {rows.length === 0 ? (
            <EmptyState
              icon={<Wallet />}
              title="No expenses yet"
              description="Record rent, salaries, utilities or any other spending to see your real cash flow."
            />
          ) : (
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-ink-600">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Expenses</caption>
                <thead className="bg-ink-850 text-xs uppercase tracking-wider text-mist-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Date</th>
                    <th scope="col" className="px-4 py-3 font-medium">Category</th>
                    <th scope="col" className="px-4 py-3 font-medium">Method</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-700 bg-ink-900/40">
                  {rows.map((row) => (
                    <tr key={row.id} className="hover:bg-ink-850/70">
                      <td className="px-4 py-3 text-mist-400">
                        {formatDate(row.created_at, { dateStyle: "medium" })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-mist-200">{row.category_name}</span>
                        {!row.is_paid ? <Badge tone="warning" className="ml-2">Unpaid</Badge> : null}
                        {row.reference ? <p className="text-xs text-mist-500">{row.reference}</p> : null}
                      </td>
                      <td className="px-4 py-3 capitalize text-mist-400">{row.method.replaceAll("_", " ")}</td>
                      <td className="px-4 py-3 text-right font-medium text-mist-100">
                        {formatINR(Number(row.amount_paise))}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {can(context.membership.role, "expenses:manage") ? (
                          <DeleteExpenseButton action={deleteExpenseAction.bind(null, row.id)} />
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="add-expense" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
          <h2 id="add-expense" className="mb-1 font-display text-sm font-semibold text-mist-100">
            Record an expense
          </h2>
          <p className="mb-4 text-xs text-mist-500">Visible to owners and managers only.</p>
          {can(context.membership.role, "expenses:manage") ? (
            <ExpenseForm
              action={createExpenseAction}
              categories={((categories ?? []) as { name: string }[]).map((category) => category.name)}
            />
          ) : (
            <p className="text-sm text-mist-400">Your role cannot record expenses.</p>
          )}
        </section>
      </div>
    </div>
  );
}
