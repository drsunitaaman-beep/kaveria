import type { Metadata } from "next";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { Pos, type PosCustomer, type PosProduct } from "@/components/app/pos";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  const context = await requireBusiness({ permission: "sales:create" });
  const supabase = await createClient();
  const businessId = context.business.id;

  const [{ data: products }, { data: customers }, { data: settings }] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, sku, barcode, selling_price_paise, stock_quantity, unit, product_categories(name)")
      .eq("business_id", businessId)
      .eq("status", "active")
      .order("name")
      .limit(1000),
    supabase
      .from("customers")
      .select("id, name, phone, outstanding_balance_paise")
      .eq("business_id", businessId)
      .eq("is_archived", false)
      .order("name")
      .limit(500),
    supabase
      .from("businesses")
      .select("tax_percent, tax_inclusive")
      .eq("id", businessId)
      .maybeSingle(),
  ]);

  const posProducts: PosProduct[] = (
    (products ?? []) as unknown as Array<{
      id: string;
      name: string;
      sku: string | null;
      barcode: string | null;
      selling_price_paise: number;
      stock_quantity: number | string;
      unit: string;
      product_categories: { name: string } | null;
    }>
  ).map((product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku,
    barcode: product.barcode,
    sellingPricePaise: Number(product.selling_price_paise),
    stock: Number(product.stock_quantity),
    unit: product.unit,
    category: product.product_categories?.name ?? null,
  }));

  const posCustomers: PosCustomer[] = (
    (customers ?? []) as unknown as Array<{
      id: string;
      name: string;
      phone: string | null;
      outstanding_balance_paise: number;
    }>
  ).map((customer) => ({
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    outstandingPaise: Number(customer.outstanding_balance_paise),
  }));

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Billing"
        description="Create a bill - stock, invoice number and customer balance update together."
      />
      <Pos
        businessId={businessId}
        products={posProducts}
        customers={posCustomers}
        taxPercent={Number(settings?.tax_percent ?? 0)}
        taxInclusive={Boolean(settings?.tax_inclusive)}
      />
    </div>
  );
}
