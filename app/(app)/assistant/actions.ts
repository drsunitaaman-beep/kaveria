"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { actionContext } from "@/lib/auth";
import { askAi, assistantSystemPrompt, isAiConfigured } from "@/lib/ai";
import { rateLimit, pruneRateLimits } from "@/lib/rate-limit";
import { getDashboardSummary } from "@/lib/data/dashboard";

export type AssistantResult =
  | { ok: true; answer: string }
  | { ok: false; message: string; needsSetup?: boolean };

/** Only a bounded, authorised snapshot of business data is sent to the AI. */
async function buildBusinessSnapshot(businessId: string, businessName: string): Promise<string> {
  const supabase = await createClient();

  const [summary, lowStock, openOrders, topDebtors] = await Promise.all([
    getDashboardSummary(supabase, businessId),
    supabase
      .from("products")
      .select("name, stock_quantity, unit, low_stock_threshold")
      .eq("business_id", businessId)
      .eq("status", "active")
      .order("stock_quantity", { ascending: true })
      .limit(15),
    supabase
      .from("orders")
      .select("order_number, status, type, total_paise, created_at")
      .eq("business_id", businessId)
      .in("status", ["pending", "preparing", "ready"])
      .order("created_at")
      .limit(10),
    supabase
      .from("customers")
      .select("name, outstanding_balance_paise")
      .eq("business_id", businessId)
      .gt("outstanding_balance_paise", 0)
      .order("outstanding_balance_paise", { ascending: false })
      .limit(10),
  ]);

  const snapshot = {
    business: businessName,
    today: {
      sales_paise: summary.today_sales_paise,
      bills: summary.today_sales_count,
    },
    this_month_sales_paise: summary.month_sales_paise,
    total_revenue_paise: summary.total_revenue_paise,
    product_count: summary.product_count,
    low_stock_count: summary.low_stock_count,
    pending_orders: summary.pending_orders,
    customer_count: summary.customer_count,
    outstanding_from_customers_paise: summary.outstanding_paise,
    low_stock_products: lowStock.data ?? [],
    open_orders: openOrders.data ?? [],
    customers_with_dues: topDebtors.data ?? [],
    recent_sales: summary.recent_sales,
    note: "All *_paise values are integer paise (divide by 100 for ₹).",
  };

  // Bounded size so a huge catalogue can never blow up the prompt.
  return JSON.stringify(snapshot).slice(0, 12_000);
}

export async function askAssistantAction(question: string): Promise<AssistantResult> {
  const guard = await actionContext("assistant:use");
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = z.string().trim().min(2, "Ask a question").max(1000, "Keep it under 1000 characters").safeParse(question);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid question" };
  }

  if (!isAiConfigured()) {
    return {
      ok: false,
      needsSetup: true,
      message:
        "The AI assistant is not configured on this deployment. Add AI_API_KEY and AI_MODEL to the server environment to enable it - everything else in KAVERIA keeps working.",
    };
  }

  pruneRateLimits();
  const limited = rateLimit(`assistant:${guard.context.user.id}`, {
    limit: 20,
    windowMs: 60 * 60 * 1000,
  });
  if (!limited.ok) {
    return {
      ok: false,
      message: `You reached the assistant limit for now. Try again in ${Math.ceil(limited.retryAfterSeconds / 60)} minutes.`,
    };
  }

  const snapshot = await buildBusinessSnapshot(
    guard.context.business.id,
    guard.context.business.name,
  );

  const result = await askAi([
    { role: "system", content: assistantSystemPrompt(snapshot, guard.context.business.name) },
    { role: "user", content: parsed.data },
  ]);

  if (!result.ok) {
    return {
      ok: false,
      message:
        result.reason === "timeout"
          ? "The assistant took too long to answer. Please try again."
          : result.reason === "not_configured"
            ? "The AI assistant is not configured on this deployment."
            : "The assistant is unavailable right now. Please try again in a moment.",
    };
  }

  return { ok: true, answer: result.answer };
}
