import type { Metadata } from "next";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { updateBusinessAction } from "@/app/(app)/settings/actions";
import { PageHeader } from "@/components/app/page-header";
import { BusinessSettingsForm } from "@/components/app/settings-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Business settings" };

export default async function BusinessSettingsPage() {
  const context = await requireBusiness({ permission: "business:view" });
  const supabase = await createClient();
  const { data: business } = await supabase
    .from("businesses")
    .select("name, phone, email, address, gstin, invoice_prefix, tax_percent, tax_inclusive, low_stock_default")
    .eq("id", context.business.id)
    .maybeSingle();

  const editable = can(context.membership.role, "business:manage_settings");

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Business settings"
        description="Applies to invoices, billing and stock defaults for this workspace."
      />

      {!editable ? (
        <Alert tone="info" className="mb-5">
          Only owners and managers can change business settings. You can read the current
          configuration below.
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Profile & billing defaults</CardTitle>
          <CardDescription>
            Shown on receipts and used by the billing screen. Tax settings affect how bill totals are calculated.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {business ? (
            <BusinessSettingsForm
              action={updateBusinessAction}
              defaults={{
                name: business.name,
                phone: business.phone ?? "",
                email: business.email ?? "",
                address: business.address ?? "",
                gstin: business.gstin ?? "",
                invoicePrefix: business.invoice_prefix,
                taxPercent: String(business.tax_percent ?? 0),
                taxInclusive: Boolean(business.tax_inclusive),
                lowStockDefault: String(business.low_stock_default ?? 5),
              }}
            />
          ) : (
            <p className="text-sm text-mist-400">Could not load the business profile.</p>
          )}
          {!editable && business ? (
            <dl className="mt-4 grid gap-2 text-sm text-mist-300 sm:grid-cols-2">
              <div>Name: {business.name}</div>
              <div>Invoice prefix: {business.invoice_prefix}</div>
              <div>Tax: {String(business.tax_percent)}% {business.tax_inclusive ? "(included)" : "(added)"}</div>
              <div>Address: {business.address ?? "-"}</div>
            </dl>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
