import type { Metadata } from "next";
import Link from "next/link";
import { Package, Plus, Search } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { formatINR } from "@/lib/money";
import { sanitizeSearchTerm } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";

export const metadata: Metadata = { title: "Inventory" };

interface Row {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  stock_quantity: number | string;
  unit: string;
  low_stock_threshold: number | string;
  selling_price_paise: number | string;
  status: string;
  product_categories: { name: string } | null;
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string }>;
}) {
  const { q = "", filter = "active" } = await searchParams;
  const context = await requireBusiness({ permission: "inventory:view" });
  const supabase = await createClient();

  const term = sanitizeSearchTerm(q);
  const showArchived = filter === "archived";

  let query = supabase
    .from("products")
    .select(
      "id, name, sku, barcode, stock_quantity, unit, low_stock_threshold, selling_price_paise, status, product_categories(name)",
      { count: "exact" },
    )
    .eq("business_id", context.business.id)
    .eq("status", showArchived ? "archived" : "active")
    .order("name", { ascending: true })
    .limit(filter === "low_stock" ? 1000 : 100);

  if (term) {
    query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%,barcode.ilike.%${term}%`);
  }

  const { data, count, error } = await query;
  let rows = (data ?? []) as unknown as Row[];

  if (filter === "low_stock") {
    rows = rows.filter(
      (row) => Number(row.stock_quantity) <= Number(row.low_stock_threshold),
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Inventory"
        description={`${context.business.name} · products, prices and stock`}
        actions={
          can(context.membership.role, "inventory:create") ? (
            <Link href="/inventory/new" className={buttonStyles({ size: "sm" })}>
              <Plus className="size-4" aria-hidden="true" />
              Add product
            </Link>
          ) : null
        }
      />

      <form method="get" className="mb-5 flex flex-wrap items-end gap-2" role="search">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist-500" aria-hidden="true" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search by name, SKU or barcode..."
            aria-label="Search products"
            className="pl-9"
          />
        </div>
        <Select name="filter" defaultValue={filter} aria-label="Filter products" className="w-auto">
          <option value="active">Active</option>
          <option value="low_stock">Low stock</option>
          <option value="archived">Archived</option>
        </Select>
        <button type="submit" className={buttonStyles({ variant: "secondary" })}>
          Search
        </button>
      </form>

      {error ? (
        <EmptyState
          icon={<Package />}
          title="Could not load products"
          description="Please refresh the page. If this continues, sign in again."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Package />}
          title={term ? "No products match your search" : showArchived ? "No archived products" : "No products yet"}
          description={
            term
              ? "Try a different name, SKU or barcode."
              : "Add your first product to start billing and tracking stock."
          }
          action={
            !term && can(context.membership.role, "inventory:create") ? (
              <Link href="/inventory/new" className={buttonStyles({ size: "sm" })}>
                Add product
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-ink-600">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <caption className="sr-only">Products</caption>
                <thead className="bg-ink-850 text-xs uppercase tracking-wider text-mist-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Product</th>
                    <th scope="col" className="px-4 py-3 font-medium">Category</th>
                    <th scope="col" className="px-4 py-3 font-medium">Stock</th>
                    <th scope="col" className="px-4 py-3 font-medium">Selling price</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-700 bg-ink-900/40">
                  {rows.map((row) => {
                    const stock = Number(row.stock_quantity);
                    const low = stock <= Number(row.low_stock_threshold);
                    return (
                      <tr key={row.id} className="transition-colors hover:bg-ink-850/70">
                        <td className="px-4 py-3">
                          <Link href={`/inventory/${row.id}`} className="font-medium text-mist-100 hover:text-electric-300">
                            {row.name}
                          </Link>
                          <p className="text-xs text-mist-500">
                            {row.sku ? `SKU ${row.sku}` : row.barcode ? row.barcode : "No SKU"}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-mist-400">
                          {row.product_categories?.name ?? "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span className={low ? "font-medium text-warning-400" : "text-mist-200"}>
                            {stock} {row.unit}
                          </span>
                          {low ? (
                            <Badge tone="warning" className="ml-2">
                              Low
                            </Badge>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-mist-200">
                          {formatINR(Number(row.selling_price_paise))}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={row.status === "active" ? "success" : "neutral"}>
                            {row.status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          {typeof count === "number" ? (
            <p className="mt-3 text-xs text-mist-500">
              {rows.length} shown{filter !== "low_stock" ? ` of ${count}` : ""}
              {filter === "low_stock" ? " low-stock products" : ""}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
