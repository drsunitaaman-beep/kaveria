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
  addOrderItemAction,
  removeOrderItemAction,
  updateOrderStatusAction,
} from "@/app/(app)/orders/actions";
import { PageHeader } from "@/components/app/page-header";
import {
  AddOrderItemForm,
  OrderStatusForm,
  RemoveOrderItemButton,
} from "@/components/app/order-forms";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Order" };

const STATUS_TONE: Record<string, BadgeTone> = {
  pending: "warning",
  preparing: "brand",
  ready: "cyan",
  completed: "success",
  cancelled: "danger",
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await requireBusiness({ permission: "orders:view" });
  const supabase = await createClient();
  const businessId = context.business.id;

  const { data: order } = await supabase
    .from("orders")
    .select("id, order_number, customer_name, customer_phone, type, status, total_paise, notes, delivery_address, created_at, customers(name)")
    .eq("id", id)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!order) notFound();

  const row = order as unknown as {
    id: string;
    order_number: string;
    customer_name: string | null;
    customer_phone: string | null;
    type: string;
    status: string;
    total_paise: number;
    notes: string | null;
    delivery_address: string | null;
    created_at: string;
    customers: { name: string } | null;
  };

  const [{ data: items }, { data: events }, { data: products }] = await Promise.all([
    supabase.from("order_items").select("id, name, quantity, unit_price_paise, line_total_paise").eq("order_id", id),
    supabase.from("order_events").select("id, from_status, to_status, created_at").eq("order_id", id).order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select("id, name, selling_price_paise")
      .eq("business_id", businessId)
      .eq("status", "active")
      .order("name")
      .limit(500),
  ]);

  const closed = row.status === "completed" || row.status === "cancelled";
  const statusAction = updateOrderStatusAction.bind(null, id);
  const addItemAction = addOrderItemAction.bind(null, id);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mist-400 hover:text-mist-100">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Orders
      </Link>

      <PageHeader
        title={row.order_number}
        description={`${row.customers?.name ?? row.customer_name ?? "Walk-in"} · ${row.type} · ${formatDate(row.created_at, { dateStyle: "medium", timeStyle: "short" })}`}
        actions={<Badge tone={STATUS_TONE[row.status] ?? "neutral"}>{row.status}</Badge>}
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Items · {formatINR(Number(row.total_paise))}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {((items ?? []) as { id: string; name: string; quantity: number; unit_price_paise: number; line_total_paise: number }[]).length === 0 ? (
                <EmptyState title="No items yet" description="Add products to this order below." />
              ) : (
                <ul className="divide-y divide-ink-700">
                  {((items ?? []) as { id: string; name: string; quantity: number; unit_price_paise: number; line_total_paise: number }[]).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div>
                        <p className="text-mist-200">{item.name}</p>
                        <p className="text-xs text-mist-500">
                          {Number(item.quantity)} × {formatINR(Number(item.unit_price_paise))}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-mist-100">{formatINR(Number(item.line_total_paise))}</span>
                        {can(context.membership.role, "orders:manage") && !closed ? (
                          <RemoveOrderItemButton action={removeOrderItemAction.bind(null, id, item.id)} />
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {can(context.membership.role, "orders:manage") ? (
                <div className="border-t border-ink-600 pt-4">
                  <AddOrderItemForm
                    action={addItemAction}
                    disabled={closed}
                    products={((products ?? []) as { id: string; name: string; selling_price_paise: number }[]).map((product) => ({
                      id: product.id,
                      name: product.name,
                      price: formatINR(Number(product.selling_price_paise)),
                    }))}
                  />
                </div>
              ) : null}
            </CardContent>
          </Card>

          {row.notes || row.delivery_address ? (
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-mist-300">
                {row.customer_phone ? <p>Phone: {row.customer_phone}</p> : null}
                {row.delivery_address ? <p>Delivery: {row.delivery_address}</p> : null}
                {row.notes ? <p>Notes: {row.notes}</p> : null}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          {can(context.membership.role, "orders:manage") ? (
            <Card>
              <CardHeader>
                <CardTitle>Status</CardTitle>
              </CardHeader>
              <CardContent>
                <OrderStatusForm action={statusAction} current={row.status} />
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="size-4 text-mist-500" aria-hidden="true" />
                History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(events ?? []).length === 0 ? (
                <p className="text-sm text-mist-400">No status changes yet.</p>
              ) : (
                <ol className="space-y-3">
                  {((events ?? []) as { id: string; from_status: string | null; to_status: string; created_at: string }[]).map((event) => (
                    <li key={event.id} className="flex items-start gap-3 text-sm">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-400" aria-hidden="true" />
                      <div>
                        <p className="text-mist-200">
                          {event.from_status ? `${event.from_status} → ` : "Created as "}
                          <span className="font-medium">{event.to_status}</span>
                        </p>
                        <p className="text-xs text-mist-500">
                          {formatDate(event.created_at, { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
