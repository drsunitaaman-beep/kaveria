import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { CustomerForm, CustomerPaymentForm } from "@/components/app/customer-forms";
import { CustomerArchiveToggle } from "@/components/app/customer-archive-toggle";
import { recordCustomerPaymentAction, updateCustomerAction } from "@/app/(app)/customers/actions";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Customer" };

const STATUS_TONE: Record<string, BadgeTone> = {
  completed: "success",
  cancelled: "danger",
  refunded: "warning",
  partially_refunded: "warning",
};

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await requireBusiness({ permission: "customers:view" });
  const supabase = await createClient();
  const businessId = context.business.id;

  const { data: customer } = await supabase
    .from("customers")
    .select("id, name, phone, email, address, notes, outstanding_balance_paise, is_archived, created_at")
    .eq("id", id)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!customer) notFound();

  const row = customer as unknown as {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
    outstanding_balance_paise: number;
    is_archived: boolean;
    created_at: string;
  };

  const [{ data: sales }, { data: payments }] = await Promise.all([
    supabase
      .from("sales")
      .select("id, invoice_number, total_paise, due_paise, status, created_at")
      .eq("customer_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("payments")
      .select("id, amount_paise, method, reference, paid_at")
      .eq("customer_id", id)
      .eq("direction", "received")
      .order("paid_at", { ascending: false })
      .limit(20),
  ]);

  const updateAction = updateCustomerAction.bind(null, id);
  const paymentAction = recordCustomerPaymentAction.bind(null, id);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/customers" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mist-400 hover:text-mist-100">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Customers
      </Link>

      <PageHeader
        title={row.name}
        description={`Customer since ${formatDate(row.created_at)}${row.phone ? ` · ${row.phone}` : ""}`}
        actions={
          <>
            {row.is_archived ? <Badge tone="neutral">Archived</Badge> : null}
            <Badge tone={Number(row.outstanding_balance_paise) > 0 ? "warning" : "success"}>
              {Number(row.outstanding_balance_paise) > 0
                ? `${formatINR(Number(row.outstanding_balance_paise))} outstanding`
                : "No dues"}
            </Badge>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent>
            {can(context.membership.role, "customers:manage") ? (
              <CustomerForm action={updateAction} submitLabel="Save changes" defaults={row} />
            ) : (
              <dl className="space-y-1 text-sm text-mist-300">
                <div>Phone: {row.phone ?? "-"}</div>
                <div>Email: {row.email ?? "-"}</div>
                <div>Address: {row.address ?? "-"}</div>
              </dl>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          {can(context.membership.role, "payments:record") && Number(row.outstanding_balance_paise) > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Record a payment</CardTitle>
              </CardHeader>
              <CardContent>
                <CustomerPaymentForm
                  action={paymentAction}
                  outstanding={formatINR(Number(row.outstanding_balance_paise))}
                />
              </CardContent>
            </Card>
          ) : null}

          {can(context.membership.role, "customers:manage") ? (
            <CustomerArchiveToggle customerId={id} archived={row.is_archived} />
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent purchases</CardTitle>
          </CardHeader>
          <CardContent>
            {(sales ?? []).length === 0 ? (
              <EmptyState title="No purchases yet" description="Bills for this customer will appear here." />
            ) : (
              <ul className="divide-y divide-ink-700">
                {((sales ?? []) as { id: string; invoice_number: string; total_paise: number; due_paise: number; status: string; created_at: string }[]).map((sale) => (
                  <li key={sale.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div>
                      <Link href={`/sales/${sale.id}`} className="font-medium text-mist-200 hover:text-electric-300">
                        {sale.invoice_number}
                      </Link>
                      <p className="text-xs text-mist-500">{formatDate(sale.created_at, { dateStyle: "medium", timeStyle: "short" })}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-mist-100">{formatINR(Number(sale.total_paise))}</p>
                      <Badge tone={STATUS_TONE[sale.status] ?? "neutral"}>{sale.status.replaceAll("_", " ")}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payments received</CardTitle>
          </CardHeader>
          <CardContent>
            {(payments ?? []).length === 0 ? (
              <EmptyState title="No payments yet" description="Settlements against credit bills appear here." />
            ) : (
              <ul className="divide-y divide-ink-700">
                {((payments ?? []) as { id: string; amount_paise: number; method: string; reference: string | null; paid_at: string }[]).map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div>
                      <p className="capitalize text-mist-200">{payment.method.replaceAll("_", " ")}</p>
                      <p className="text-xs text-mist-500">{formatDate(payment.paid_at, { dateStyle: "medium", timeStyle: "short" })}</p>
                    </div>
                    <p className="text-success-400">{formatINR(Number(payment.amount_paise))}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
