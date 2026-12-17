import { NextResponse, type NextRequest } from "next/server";
import { getBusinessContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can } from "@/lib/permissions";
import { getSalesReport, reportRange } from "@/lib/data/reports";
import { toCsv } from "@/lib/csv";

/** CSV exports for reports - permission checked server-side. */
export async function GET(request: NextRequest) {
  const context = await getBusinessContext();
  if (!context) {
    return NextResponse.json({ error: "No business selected." }, { status: 403 });
  }
  if (!can(context.membership.role, "reports:export")) {
    return NextResponse.json({ error: "You do not have permission to export reports." }, { status: 403 });
  }

  const params = request.nextUrl.searchParams;
  const { days, from, to } = reportRange(params.get("days") ?? undefined);
  const type = params.get("type") === "products" ? "products" : "daily";

  const supabase = await createClient();
  const report = await getSalesReport(supabase, context.business.id, from, to);

  const csv =
    type === "products"
      ? toCsv(
          ["Product", "Quantity sold", "Revenue (₹)"],
          report.top_products.map((product) => [
            product.product_name,
            product.quantity,
            (product.revenue_paise / 100).toFixed(2),
          ]),
        )
      : toCsv(
          ["Date", "Sales count", "Revenue (₹)", "Tax (₹)"],
          report.daily.map((day) => [
            day.day,
            day.sales_count,
            (day.total_paise / 100).toFixed(2),
            (day.tax_paise / 100).toFixed(2),
          ]),
        );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kaveria-${type}-${days}d.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
