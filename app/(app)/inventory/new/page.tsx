import type { Metadata } from "next";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createProductAction } from "@/app/(app)/inventory/actions";
import { PageHeader } from "@/components/app/page-header";
import { ProductForm } from "@/components/app/product-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  const context = await requireBusiness({ permission: "inventory:create" });
  const supabase = await createClient();

  const [{ data: suppliers }, { data: categories }] = await Promise.all([
    supabase
      .from("suppliers")
      .select("id, name")
      .eq("business_id", context.business.id)
      .eq("is_archived", false)
      .order("name"),
    supabase
      .from("product_categories")
      .select("name")
      .eq("business_id", context.business.id)
      .order("name"),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Add product"
        description="Create a product with pricing, stock and an optional opening quantity."
      />
      <Card>
        <CardContent>
          <ProductForm
            action={createProductAction}
            suppliers={(suppliers ?? []) as { id: string; name: string }[]}
            categoryNames={((categories ?? []) as { name: string }[]).map((c) => c.name)}
            submitLabel="Create product"
          />
        </CardContent>
      </Card>
    </div>
  );
}
