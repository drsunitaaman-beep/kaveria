import type { SupabaseClient } from "@supabase/supabase-js";

export interface DashboardSummary {
  today_sales_paise: number;
  today_sales_count: number;
  month_sales_paise: number;
  total_revenue_paise: number;
  product_count: number;
  low_stock_count: number;
  pending_orders: number;
  customer_count: number;
  outstanding_paise: number;
  unread_notifications: number;
  recent_sales: {
    id: string;
    invoice_number: string;
    total_paise: number;
    status: string;
    created_at: string;
  }[];
  daily_series: { day: string; total_paise: number; sales_count: number }[];
}

const EMPTY_SUMMARY: DashboardSummary = {
  today_sales_paise: 0,
  today_sales_count: 0,
  month_sales_paise: 0,
  total_revenue_paise: 0,
  product_count: 0,
  low_stock_count: 0,
  pending_orders: 0,
  customer_count: 0,
  outstanding_paise: 0,
  unread_notifications: 0,
  recent_sales: [],
  daily_series: [],
};

/**
 * Reads the dashboard in one authorised RPC call.
 * RLS and the function's own membership check protect the data.
 */
export async function getDashboardSummary(
  supabase: SupabaseClient,
  businessId: string,
): Promise<DashboardSummary> {
  const { data, error } = await supabase.rpc("dashboard_summary", {
    p_business_id: businessId,
  });

  if (error) {
    console.error("[dashboard] summary failed:", error.code);
    return EMPTY_SUMMARY;
  }

  const raw = (data ?? {}) as Partial<DashboardSummary>;
  return {
    ...EMPTY_SUMMARY,
    ...raw,
    recent_sales: raw.recent_sales ?? [],
    daily_series: raw.daily_series ?? [],
  };
}
