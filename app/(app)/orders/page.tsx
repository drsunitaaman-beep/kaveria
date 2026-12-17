import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { createOrderAction } from "@/app/(app)/orders/actions";
import { PageHeader } from "@/components/app/page-header";
import { CreateOrderForm } from "@/components/app/order-forms";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Orders" };

const STATUS_TONE: Record<string, BadgeTone> = {
  pending: "warning",
  preparing: "brand",
  ready: "cyan",
  completed: "success",
  cancelled: "danger",
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "open" } = await searchParams;
  const context = await requireBusiness({ permission: "orders:view" });
  const supabase = await createClient();

  let query = supabase
    .from("orders")
    .select("id, order_number, customer_name, type, status, total_paise, created_at, customers(name)")
    .eq("business_id", context.business.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (status === "open") query = query.in("status", ["pending", "preparing", "ready"]);
  else if (["pending", "preparing", "ready", "completed", "cancelled"].includes(status)) {
    query = query.eq("status", status);
  }

  const [{ data: orders }, { data: customers }] = await Promise.all([
    query,
    supabase
      .from("customers")
      .select("id, name")
      .eq("business_id", context.business.id)
      .eq("is_archived", false)
      .order("name")
      .limit(300),
  ]);

  const rows = (orders ?? []) as unknown as Array<{
    id: string;
    order_number: string;
    customer_name: string | null;
    type: string;
    status: string;
    total_paise: number;
    created_at: string;
    customers: { name: string } | null;
  }>;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Orders"
        description="Pickup and delivery orders with a recorded status history."
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Order list" className="space-y-4">
          <form method="get" className="flex items-center gap-2">
            <Select name="status" defaultValue={status} aria-label="Filter orders" className="w-auto">
              <option value="open">Open orders</option>
              <option value="pending">Pending</option>
              <option value="preparing">Preparing</option>
              <option value="ready">Ready</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="all">All</option>
            </Select>
            <button type="submit" className={buttonStyles({ variant: "secondary", size: "md" })}>
              Apply
            </button>
          </form>

          {rows.length === 0 ? (
            <EmptyState
              icon={<ClipboardList />}
              title="No orders here"
              description="Create an order for a pickup or delivery and track it to completion."
            />
          ) : (
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-ink-600">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Orders</caption>
                <thead className="bg-ink-850 text-xs uppercase tracking-wider text-mist-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Order</th>
                    <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                    <th scope="col" className="px-4 py-3 font-medium">Type</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Total</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-700 bg-ink-900/40">
                  {rows.map((order) => (
                    <tr key={order.id} className="hover:bg-ink-850/70">
                      <td className="px-4 py-3">
                        <Link href={`/orders/${order.id}`} className="font-medium text-mist-100 hover:text-electric-300">
                          {order.order_number}
                        </Link>
                        <p className="text-xs text-mist-500">
                          {formatDate(order.created_at, { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-mist-300">
                        {order.customers?.name ?? order.customer_name ?? "-"}
                      </td>
                      <td className="px-4 py-3 capitalize text-mist-400">{order.type}</td>
                      <td className="px-4 py-3 text-right text-mist-200">{formatINR(Number(order.total_paise))}</td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[order.status] ?? "neutral"}>{order.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="new-order" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
          <h2 id="new-order" className="mb-1 flex items-center gap-2 font-display text-sm font-semibold text-mist-100">
            <Plus className="size-4 text-mist-500" aria-hidden="true" />
            New order
          </h2>
          <p className="mb-4 text-xs text-mist-500">Items are added after the order is created.</p>
          {can(context.membership.role, "orders:manage") ? (
            <CreateOrderForm
              action={createOrderAction}
              customers={((customers ?? []) as { id: string; name: string }[])}
            />
          ) : (
            <p className="text-sm text-mist-400">Your role cannot create orders.</p>
          )}
        </section>
      </div>
    </div>
  );
}
