import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Boxes, History } from "lucide-react";
import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR, paiseToRupeeString } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { ProductForm } from "@/components/app/product-form";
import { StockAdjustForm } from "@/components/app/stock-adjust-form";
import { ArchiveProductForm } from "@/components/app/archive-product-form";
import {
  adjustStockAction,
  archiveProductAction,
  updateProductAction,
} from "@/app/(app)/inventory/actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Product" };

interface Movement {
  id: string;
  movement_type: string;
  quantity_delta: number | string;
  quantity_after: number | string;
  reason: string | null;
  created_at: string;
}

const MOVEMENT_TONES: Record<string, "success" | "danger" | "warning" | "brand" | "neutral"> = {
  sale: "brand",
  sale_cancel: "success",
  purchase: "success",
  return: "success",
  adjustment: "warning",
  damage: "danger",
  opening: "neutral",
  purchase_cancel: "danger",
};

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await requireBusiness({ permission: "inventory:view" });
  const supabase = await createClient();
  const businessId = context.business.id;

  const { data: product } = await supabase
    .from("products")
    .select("*, product_categories(name), suppliers(name)")
    .eq("id", id)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!product) notFound();

  const [{ data: movements }, { data: suppliers }, { data: categories }] = await Promise.all([
    supabase
      .from("stock_movements")
      .select("id, movement_type, quantity_delta, quantity_after, reason, created_at")
      .eq("product_id", id)
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("suppliers")
      .select("id, name")
      .eq("business_id", businessId)
      .eq("is_archived", false)
      .order("name"),
    supabase.from("product_categories").select("name").eq("business_id", businessId).order("name"),
  ]);

  const row = product as unknown as {
    id: string;
    name: string;
    sku: string | null;
    barcode: string | null;
    unit: string;
    purchase_price_paise: number;
    selling_price_paise: number;
    stock_quantity: number | string;
    low_stock_threshold: number | string;
    status: string;
    description: string | null;
    supplier_id: string | null;
    product_categories: { name: string } | null;
    suppliers: { name: string } | null;
  };

  const stock = Number(row.stock_quantity);
  const low = stock <= Number(row.low_stock_threshold);
  const updateAction = updateProductAction.bind(null, id);
  const archiveAction = archiveProductAction.bind(null, id);

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/inventory"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-mist-400 hover:text-mist-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Inventory
      </Link>

      <PageHeader
        title={row.name}
        description={`${row.product_categories?.name ?? "Uncategorised"} · ${row.sku ? `SKU ${row.sku}` : "No SKU"} · ${row.unit}`}
        actions={
          <Badge tone={row.status === "active" ? "success" : "neutral"}>{row.status}</Badge>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-ink-600 bg-ink-850/70 p-4">
          <p className="text-xs uppercase tracking-wider text-mist-500">In stock</p>
          <p className={`mt-1 font-display text-2xl font-semibold ${low ? "text-warning-400" : "text-mist-100"}`}>
            {stock} <span className="text-sm font-normal text-mist-400">{row.unit}</span>
          </p>
          {low ? <Badge tone="warning" className="mt-1">At or below threshold ({Number(row.low_stock_threshold)})</Badge> : null}
        </div>
        <div className="rounded-xl border border-ink-600 bg-ink-850/70 p-4">
          <p className="text-xs uppercase tracking-wider text-mist-500">Selling price</p>
          <p className="mt-1 font-display text-2xl font-semibold text-mist-100">
            {formatINR(row.selling_price_paise)}
          </p>
          <p className="text-xs text-mist-500">
            Cost {formatINR(row.purchase_price_paise)} · margin{" "}
            {formatINR(row.selling_price_paise - row.purchase_price_paise)}
          </p>
        </div>
        <div className="rounded-xl border border-ink-600 bg-ink-850/70 p-4">
          <p className="text-xs uppercase tracking-wider text-mist-500">Supplier</p>
          <p className="mt-1 text-lg font-medium text-mist-100">{row.suppliers?.name ?? "None"}</p>
          <p className="text-xs text-mist-500">{row.barcode ? `Barcode ${row.barcode}` : "No barcode"}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Edit product</CardTitle>
          </CardHeader>
          <CardContent>
            {can(context.membership.role, "inventory:edit") ? (
              <ProductForm
                action={updateAction}
                isEdit
                submitLabel="Save changes"
                suppliers={(suppliers ?? []) as { id: string; name: string }[]}
                categoryNames={((categories ?? []) as { name: string }[]).map((c) => c.name)}
                defaults={{
                  id,
                  name: row.name,
                  sku: row.sku,
                  barcode: row.barcode,
                  categoryName: row.product_categories?.name ?? null,
                  supplierId: row.supplier_id,
                  unit: row.unit,
                  purchasePrice: paiseToRupeeString(row.purchase_price_paise),
                  sellingPrice: paiseToRupeeString(row.selling_price_paise),
                  lowStockThreshold: Number(row.low_stock_threshold),
                  description: row.description,
                }}
              />
            ) : (
              <p className="text-sm text-mist-400">Your role cannot edit products.</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Adjust stock</CardTitle>
            </CardHeader>
            <CardContent>
              {can(context.membership.role, "inventory:adjust") ? (
                <StockAdjustForm action={adjustStockAction} productId={id} />
              ) : (
                <p className="text-sm text-mist-400">Your role cannot adjust stock.</p>
              )}
            </CardContent>
          </Card>

          {can(context.membership.role, "inventory:archive") ? (
            <ArchiveProductForm action={archiveAction} />
          ) : null}
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="size-4 text-mist-500" aria-hidden="true" />
            Stock movement history
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(movements ?? []).length === 0 ? (
            <EmptyState
              icon={<Boxes />}
              title="No stock movements yet"
              description="Sales, purchases and adjustments will appear here with a full trail."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-mist-500">
                  <tr>
                    <th scope="col" className="py-2 pr-4 font-medium">When</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Type</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Change</th>
                    <th scope="col" className="py-2 pr-4 font-medium">After</th>
                    <th scope="col" className="py-2 font-medium">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-700">
                  {((movements ?? []) as Movement[]).map((movement) => (
                    <tr key={movement.id}>
                      <td className="py-2.5 pr-4 text-mist-400">
                        {formatDate(movement.created_at, { dateStyle: "medium", timeStyle: "short" })}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge tone={MOVEMENT_TONES[movement.movement_type] ?? "neutral"}>
                          {movement.movement_type.replaceAll("_", " ")}
                        </Badge>
                      </td>
                      <td className={`py-2.5 pr-4 font-medium ${Number(movement.quantity_delta) >= 0 ? "text-success-400" : "text-danger-400"}`}>
                        {Number(movement.quantity_delta) > 0 ? "+" : ""}
                        {Number(movement.quantity_delta)}
                      </td>
                      <td className="py-2.5 pr-4 text-mist-200">{Number(movement.quantity_after)}</td>
                      <td className="py-2.5 text-mist-400">{movement.reason ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
