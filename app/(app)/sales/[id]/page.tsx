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
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PrintButton } from "@/components/app/print-button";
import { CancelSaleForm, RefundSaleForm } from "@/components/app/sale-action-forms";
import { cancelSaleAction, refundSaleAction } from "@/app/(app)/sales/actions";

export const metadata: Metadata = { title: "Sale receipt" };

const STATUS_TONE: Record<string, BadgeTone> = {
  completed: "success",
  cancelled: "danger",
  refunded: "warning",
  partially_refunded: "warning",
};

interface SaleDetail {
  id: string;
  invoice_number: string;
  status: string;
  subtotal_paise: number;
  discount_paise: number;
  tax_paise: number;
  total_paise: number;
  paid_paise: number;
  due_paise: number;
  notes: string | null;
  created_at: string;
  cancelled_at: string | null;
  cancel_reason: string | null;
  customer_id: string | null;
  customers: { name: string; phone: string | null } | null;
}

export default async function SaleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await requireBusiness({ permission: "sales:view" });
  const supabase = await createClient();
  const businessId = context.business.id;

  const { data: sale } = await supabase
    .from("sales")
    .select(
      "id, invoice_number, status, subtotal_paise, discount_paise, tax_paise, total_paise, paid_paise, due_paise, notes, created_at, cancelled_at, cancel_reason, customer_id, customers(name, phone)",
    )
    .eq("id", id)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!sale) notFound();
  const row = sale as unknown as SaleDetail;

  const [{ data: items }, { data: payments }, { data: refunds }, { data: business }] =
    await Promise.all([
      supabase
        .from("sale_items")
        .select("id, product_name, sku, quantity, unit_price_paise, discount_paise, line_total_paise")
        .eq("sale_id", id)
        .order("id"),
      supabase
        .from("sale_payments")
        .select("id, method, amount_paise, reference, received_at")
        .eq("sale_id", id)
        .order("received_at"),
      supabase
        .from("sale_refunds")
        .select("id, amount_paise, reason, restock, refunded_at")
        .eq("sale_id", id)
        .order("refunded_at", { ascending: false }),
      supabase
        .from("businesses")
        .select("name, address, phone, email, gstin")
        .eq("id", businessId)
        .maybeSingle(),
    ]);

  const refundedTotal = ((refunds ?? []) as { amount_paise: number }[]).reduce(
    (sum, refund) => sum + Number(refund.amount_paise),
    0,
  );
  const refundable = Math.max(Number(row.paid_paise) - refundedTotal, 0);

  const cancelAction = cancelSaleAction.bind(null, id);
  const refundAction = refundSaleAction.bind(null, id);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
        <Link href="/sales" className="inline-flex items-center gap-1.5 text-sm text-mist-400 hover:text-mist-100">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Sales
        </Link>
        <PrintButton />
      </div>

      <PageHeader
        title={row.invoice_number}
        description={formatDate(row.created_at, { dateStyle: "full", timeStyle: "short" })}
        actions={<Badge tone={STATUS_TONE[row.status] ?? "neutral"}>{row.status.replaceAll("_", " ")}</Badge>}
      />

      {/* Printable receipt */}
      <div className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-6 print:border-0 print:bg-white print:p-0 print:text-black">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-ink-600 pb-5 print:border-gray-300">
          <div>
            <p className="font-display text-lg font-semibold text-mist-100 print:text-black">
              {business?.name ?? context.business.name}
            </p>
            {business?.address ? (
              <p className="max-w-xs text-xs text-mist-400 print:text-gray-600">{business.address}</p>
            ) : null}
            <p className="text-xs text-mist-400 print:text-gray-600">
              {[business?.phone, business?.email].filter(Boolean).join(" · ")}
            </p>
            {business?.gstin ? (
              <p className="text-xs text-mist-400 print:text-gray-600">GSTIN: {business.gstin}</p>
            ) : null}
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest text-mist-500 print:text-gray-500">Invoice</p>
            <p className="font-medium text-mist-100 print:text-black">{row.invoice_number}</p>
            <p className="text-xs text-mist-400 print:text-gray-600">
              {formatDate(row.created_at, { dateStyle: "medium" })}
            </p>
          </div>
        </div>

        {(items ?? []).length === 0 ? (
          <p className="text-sm text-mist-400">No line items recorded.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Bill items</caption>
            <thead className="text-xs uppercase tracking-wider text-mist-500 print:text-gray-500">
              <tr>
                <th scope="col" className="py-2 font-medium">Item</th>
                <th scope="col" className="py-2 text-right font-medium">Qty</th>
                <th scope="col" className="py-2 text-right font-medium">Rate</th>
                <th scope="col" className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-700 print:divide-gray-200">
              {((items ?? []) as {
                id: string;
                product_name: string;
                sku: string | null;
                quantity: number | string;
                unit_price_paise: number | string;
                discount_paise: number | string;
                line_total_paise: number | string;
              }[]).map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 text-mist-200 print:text-black">
                    {item.product_name}
                    {item.sku ? <span className="ml-1.5 text-xs text-mist-500 print:text-gray-500">({item.sku})</span> : null}
                  </td>
                  <td className="py-2.5 text-right text-mist-300 print:text-black">{Number(item.quantity)}</td>
                  <td className="py-2.5 text-right text-mist-300 print:text-black">{formatINR(Number(item.unit_price_paise))}</td>
                  <td className="py-2.5 text-right text-mist-200 print:text-black">{formatINR(Number(item.line_total_paise))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="mt-5 ml-auto max-w-xs space-y-1 border-t border-ink-600 pt-4 text-sm print:border-gray-300">
          <div className="flex justify-between text-mist-400 print:text-gray-600">
            <span>Subtotal</span>
            <span>{formatINR(Number(row.subtotal_paise))}</span>
          </div>
          {Number(row.discount_paise) > 0 ? (
            <div className="flex justify-between text-mist-400 print:text-gray-600">
              <span>Discount</span>
              <span>-{formatINR(Number(row.discount_paise))}</span>
            </div>
          ) : null}
          <div className="flex justify-between text-mist-400 print:text-gray-600">
            <span>Tax</span>
            <span>{formatINR(Number(row.tax_paise))}</span>
          </div>
          <div className="flex justify-between border-t border-ink-600 pt-1.5 font-display text-base font-semibold text-mist-100 print:border-gray-300 print:text-black">
            <span>Total</span>
            <span>{formatINR(Number(row.total_paise))}</span>
          </div>
          <div className="flex justify-between text-mist-400 print:text-gray-600">
            <span>Paid</span>
            <span>{formatINR(Number(row.paid_paise))}</span>
          </div>
          {Number(row.due_paise) > 0 ? (
            <div className="flex justify-between font-medium text-warning-400">
              <span>Due</span>
              <span>{formatINR(Number(row.due_paise))}</span>
            </div>
          ) : null}
        </div>

        <div className="mt-6 border-t border-ink-600 pt-4 print:border-gray-300">
          <p className="mb-1 text-xs uppercase tracking-widest text-mist-500 print:text-gray-500">
            Payments received
          </p>
          {(payments ?? []).length === 0 ? (
            <p className="text-sm text-mist-400 print:text-gray-600">No payment received (credit bill).</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {((payments ?? []) as { id: string; method: string; amount_paise: number; reference: string | null }[]).map(
                (payment) => (
                  <li key={payment.id} className="flex justify-between text-mist-300 print:text-black">
                    <span className="capitalize">
                      {payment.method.replaceAll("_", " ")}
                      {payment.reference ? ` · ${payment.reference}` : ""}
                    </span>
                    <span>{formatINR(Number(payment.amount_paise))}</span>
                  </li>
                ),
              )}
            </ul>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-mist-500 print:text-gray-500">
          Thank you for your business.
        </p>
      </div>

      {row.notes ? (
        <p className="mt-3 text-sm text-mist-400">Note: {row.notes}</p>
      ) : null}

      {row.status === "cancelled" ? (
        <p className="mt-3 text-sm text-danger-400">
          Cancelled {row.cancelled_at ? formatDate(row.cancelled_at) : ""} - {row.cancel_reason}
        </p>
      ) : null}

      {(refunds ?? []).length > 0 ? (
        <Card className="mt-5 print:hidden">
          <CardContent className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-mist-500">Refunds</p>
            {((refunds ?? []) as { id: string; amount_paise: number; reason: string; restock: boolean; refunded_at: string }[]).map(
              (refund) => (
                <div key={refund.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-mist-300">
                    {refund.reason} {refund.restock ? "· restocked" : ""}
                  </span>
                  <span className="text-mist-100">{formatINR(Number(refund.amount_paise))}</span>
                </div>
              ),
            )}
          </CardContent>
        </Card>
      ) : null}

      <div className="mt-5 space-y-4 print:hidden">
        {can(context.membership.role, "sales:cancel") && row.status === "completed" ? (
          <CancelSaleForm action={cancelAction} />
        ) : null}
        {can(context.membership.role, "sales:refund") && refundable > 0 && row.status !== "cancelled" ? (
          <RefundSaleForm action={refundAction} maxRefundable={formatINR(refundable)} />
        ) : null}
      </div>
    </div>
  );
}
