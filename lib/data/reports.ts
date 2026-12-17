import type { SupabaseClient } from "@supabase/supabase-js";

export interface ReportDaily {
  day: string;
  total_paise: number;
  sales_count: number;
  tax_paise: number;
}

export interface ReportProduct {
  product_name: string;
  quantity: number;
  revenue_paise: number;
}

export interface ReportData {
  sales_count: number;
  gross_paise: number;
  tax_paise: number;
  discount_paise: number;
  refund_paise: number;
  expense_paise: number;
  outstanding_paise: number;
  top_products: ReportProduct[];
  daily: ReportDaily[];
}

const EMPTY: ReportData = {
  sales_count: 0,
  gross_paise: 0,
  tax_paise: 0,
  discount_paise: 0,
  refund_paise: 0,
  expense_paise: 0,
  outstanding_paise: 0,
  top_products: [],
  daily: [],
};

function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function getSalesReport(
  supabase: SupabaseClient,
  businessId: string,
  from: Date,
  to: Date,
): Promise<ReportData> {
  const { data, error } = await supabase.rpc("sales_report", {
    p_business_id: businessId,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });

  if (error || !data) {
    console.error("[reports] sales_report failed:", error?.code);
    return EMPTY;
  }

  const raw = data as Record<string, unknown>;
  const daily = Array.isArray(raw.daily) ? raw.daily : [];
  const top = Array.isArray(raw.top_products) ? raw.top_products : [];

  return {
    sales_count: num(raw.sales_count),
    gross_paise: num(raw.gross_paise),
    tax_paise: num(raw.tax_paise),
    discount_paise: num(raw.discount_paise),
    refund_paise: num(raw.refund_paise),
    expense_paise: num(raw.expense_paise),
    outstanding_paise: num(raw.outstanding_paise),
    top_products: (top as Record<string, unknown>[]).map((item) => ({
      product_name: String(item.product_name ?? "Item"),
      quantity: num(item.quantity),
      revenue_paise: num(item.revenue_paise),
    })),
    daily: (daily as Record<string, unknown>[]).map((item) => ({
      day: String(item.day ?? "").slice(0, 10),
      total_paise: num(item.total_paise),
      sales_count: num(item.sales_count),
      tax_paise: num(item.tax_paise),
    })),
  };
}

/** Parses the ?days= parameter into a safe range. */
export function reportRange(daysParam: string | undefined): { days: number; from: Date; to: Date } {
  const days = ["7", "30", "90"].includes(daysParam ?? "") ? Number(daysParam) : 30;
  const to = new Date();
  const from = new Date(to.getTime() - days * 86_400_000);
  return { days, from, to };
}
