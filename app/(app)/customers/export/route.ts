import { NextResponse } from "next/server";
import { getBusinessContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { toCsv } from "@/lib/csv";

/**
 * Customer export. Protected by the same permission that hides the button:
 * a staff member cannot download customer data even by guessing the URL.
 */
export async function GET() {
  const context = await getBusinessContext();
  if (!context) {
    return NextResponse.json({ error: "No business selected." }, { status: 403 });
  }
  if (!can(context.membership.role, "customers:export")) {
    return NextResponse.json({ error: "You do not have permission to export customers." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select("name, phone, email, address, notes, outstanding_balance_paise, created_at")
    .eq("business_id", context.business.id)
    .order("name");

  if (error) {
    return NextResponse.json({ error: "Export failed. Please try again." }, { status: 500 });
  }

  const rows = (data ?? []) as Array<{
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
    outstanding_balance_paise: number;
    created_at: string;
  }>;

  const csv = toCsv(
    ["Name", "Phone", "Email", "Address", "Notes", "Outstanding (₹)", "Created"],
    rows.map((row) => [
      row.name,
      row.phone ?? "",
      row.email ?? "",
      row.address ?? "",
      row.notes ?? "",
      (Number(row.outstanding_balance_paise) / 100).toFixed(2),
      row.created_at,
    ]),
  );

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kaveria-customers-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
