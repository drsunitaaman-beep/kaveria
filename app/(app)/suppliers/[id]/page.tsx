import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import {
  createPurchaseAction,
  receivePurchaseAction,
  recordSupplierPaymentAction,
} from "@/app/(app)/suppliers/actions";
import { PageHeader } from "@/components/app/page-header";
import {
  PurchaseForm,
  ReceivePurchaseButton,
  SupplierPaymentForm,
} from "@/components/app/supplier-forms";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Supplier" };

const PURCHASE_TONE: Record<string, BadgeTone> = {
  draft: "warning",
  received: "success",
  cancelled: "danger",
};

export default async function SupplierDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await requireBusiness({ permission: "suppliers:view" });
  const supabase = await createClient();
  const businessId = context.business.id;

  const { data: supplier } = await supabase
    .from("suppliers")
    .select("id, name, contact_name, phone, email, address, notes, is_archived")
    .eq("id", id)
    .eq("business_id", businessId)
    .maybeSingle();
  if (!supplier) notFound();

  const row = supplier as unknown as {
    id: string;
    name: string;
    contact_name: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
    is_archived: boolean;
  };

  const [{ data: balances }, { data: purchases }, { data: payments }, { data: products }] =
    await Promise.all([
      supabase.rpc("supplier_balances", { p_business_id: businessId }),
      supabase
        .from("supplier_purchases")
        .select("id, purchase_number, status, total_paise, paid_paise, created_at")
        .eq("supplier_id", id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("supplier_payments")
        .select("id, amount_paise, method, reference, paid_at")
        .eq("supplier_id", id)
        .order("paid_at", { ascending: false })
        .limit(20),
      supabase
        .from("products")
        .select("id, name, purchase_price_paise")
        .eq("business_id", businessId)
        .eq("status", "active")
        .order("name")
        .limit(500),
    ]);

  const balance = ((balances ?? []) as { supplier_id: string; balance_paise: number }[]).find(
    (item) => item.supplier_id === id,
  );
  const balancePaise = Number(balance?.balance_paise ?? 0);

  const paymentAction = recordSupplierPaymentAction.bind(null, id);
  const purchaseAction = createPurchaseAction.bind(null, id);

  const purchaseRows = (purchases ?? []) as unknown as Array<{
    id: string;
    purchase_number: string;
    status: string;
    total_paise: number;
    paid_paise: number;
    created_at: string;
  }>;

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/suppliers" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mist-400 hover:text-mist-100">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Suppliers
      </Link>

      <PageHeader
        title={row.name}
        description={[row.contact_name, row.phone, row.email].filter(Boolean).join(" · ") || "Supplier profile"}
        actions={
          <Badge tone={balancePaise > 0 ? "warning" : "success"}>
            {balancePaise > 0 ? `${formatINR(balancePaise)} payable` : "No balance"}
          </Badge>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Record a payment</CardTitle>
          </CardHeader>
          <CardContent>
            {can(context.membership.role, "suppliers:manage") ? (
              <SupplierPaymentForm action={paymentAction} balance={formatINR(balancePaise)} />
            ) : (
              <p className="text-sm text-mist-400">Your role cannot record supplier payments.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>New purchase (stock replenishment)</CardTitle>
          </CardHeader>
          <CardContent>
            {can(context.membership.role, "suppliers:manage") ? (
              <PurchaseForm
                action={purchaseAction}
                products={((products ?? []) as { id: string; name: string; purchase_price_paise: number }[]).map(
                  (product) => ({
                    id: product.id,
                    name: product.name,
                    cost: (Number(product.purchase_price_paise) / 100).toFixed(2),
                  }),
                )}
              />
            ) : (
              <p className="text-sm text-mist-400">Your role cannot create purchases.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Purchases</CardTitle>
          </CardHeader>
          <CardContent>
            {purchaseRows.length === 0 ? (
              <EmptyState title="No purchases yet" description="Draft a purchase and receive it to add stock." />
            ) : (
              <ul className="divide-y divide-ink-700">
                {purchaseRows.map((purchase) => (
                  <li key={purchase.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-mist-200">{purchase.purchase_number}</p>
                      <p className="text-xs text-mist-500">
                        {formatDate(purchase.created_at, { dateStyle: "medium" })} ·{" "}
                        {formatINR(Number(purchase.total_paise))}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={PURCHASE_TONE[purchase.status] ?? "neutral"}>{purchase.status}</Badge>
                      {purchase.status === "draft" && can(context.membership.role, "suppliers:manage") ? (
                        <ReceivePurchaseButton action={receivePurchaseAction.bind(null, purchase.id, id)} />
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4 text-mist-500" aria-hidden="true" />
              Payments made
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(payments ?? []).length === 0 ? (
              <EmptyState title="No payments yet" description="Payments to this supplier appear here." />
            ) : (
              <ul className="divide-y divide-ink-700">
                {((payments ?? []) as { id: string; amount_paise: number; method: string; reference: string | null; paid_at: string }[]).map(
                  (payment) => (
                    <li key={payment.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div>
                        <p className="capitalize text-mist-200">{payment.method.replaceAll("_", " ")}</p>
                        <p className="text-xs text-mist-500">
                          {formatDate(payment.paid_at, { dateStyle: "medium", timeStyle: "short" })}
                          {payment.reference ? ` · ${payment.reference}` : ""}
                        </p>
                      </div>
                      <span className="text-mist-100">{formatINR(Number(payment.amount_paise))}</span>
                    </li>
                  ),
                )}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
