import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Brain,
  Building2,
  ClipboardList,
  FileSpreadsheet,
  MessageCircle,
  Package,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Truck,
  Users,
  Wallet,
  WifiOff,
} from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { PageHero } from "@/components/marketing/page-hero";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Inventory, billing, customers, orders, suppliers, expenses, reports, staff and offline billing - everything inside KAVERIA Business.",
};

const GROUPS = [
  {
    title: "Sell and bill",
    icon: ReceiptText,
    items: [
      {
        title: "Counter billing",
        body: "Product search, barcode-ready input, cart with quantity changes, discounts and configurable tax.",
      },
      {
        title: "Flexible payments",
        body: "Cash, UPI, credit and split payments recorded against each bill.",
      },
      {
        title: "Receipts and invoices",
        body: "Printable receipts and invoices generated from server-validated totals.",
      },
      {
        title: "Sales history",
        body: "Every sale, refund and cancellation kept with a clear record of what changed.",
      },
    ],
  },
  {
    title: "Manage stock",
    icon: Boxes,
    items: [
      {
        title: "Product catalogue",
        body: "SKU, barcode, category, purchase and selling price, images and low-stock thresholds.",
      },
      {
        title: "Auditable stock movements",
        body: "Every change is recorded - sales, purchases, adjustments, damaged stock - with who and when.",
      },
      {
        title: "Suppliers and purchases",
        body: "Supplier profiles, purchase records, supplier payments and pending balances.",
      },
      {
        title: "Expenses",
        body: "Categorised expenses with cash, UPI and credit tracking for a clear cash-flow picture.",
      },
    ],
  },
  {
    title: "Know your customers",
    icon: Users,
    items: [
      {
        title: "Customer profiles",
        body: "Name, optional phone and email, notes, purchase history and outstanding balances.",
      },
      {
        title: "Orders",
        body: "Pickup and delivery orders with statuses from pending to completed or cancelled.",
      },
      {
        title: "Staff and roles",
        body: "Owner, manager, cashier and staff roles with server-enforced permissions.",
      },
      {
        title: "Tasks",
        body: "Assign work to staff and track each task from open to done.",
      },
    ],
  },
  {
    title: "Understand and grow",
    icon: BarChart3,
    items: [
      {
        title: "Live dashboard",
        body: "Today's sales, revenue, low stock, pending orders and outstanding payments.",
      },
      {
        title: "Reports",
        body: "Daily, weekly and monthly reports, inventory valuation and best sellers.",
      },
      {
        title: "CSV export",
        body: "Export reports and customer data for your accountant - protected by business permissions.",
      },
      {
        title: "KAVERIA AI Assistant",
        body: "Ask about your business in Hindi, Bengali or English. Read-only by default; changes require owner confirmation.",
      },
    ],
  },
] as const;

const PLATFORM = [
  {
    icon: ShieldCheck,
    title: "Security by design",
    body: "Row-level security, strict tenant isolation, server-side validation and audit logs on sensitive actions.",
  },
  {
    icon: WifiOff,
    title: "Offline-first",
    body: "Install as a PWA, keep billing during outages, and sync queued transactions safely when you're back online.",
  },
  {
    icon: Smartphone,
    title: "Works on your devices",
    body: "Responsive layouts for counter desktops, tablets and phones.",
  },
  {
    icon: Building2,
    title: "Multi-business",
    body: "One account, several business workspaces, each isolated from the others.",
  },
  {
    icon: Brain,
    title: "AI where it helps",
    body: "An assistant that answers from your real data - never invented numbers - and asks before acting.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp (planned)",
    body: "An official WhatsApp Business Platform integration is architected for order enquiries. It activates only when credentials are configured.",
  },
] as const;

export default function FeaturesPage() {
  return (
    <>
      <MarketingHeader />
      <main id="main-content" className="flex-1">
        <PageHero
          eyebrow="Features"
          title="One platform for the whole business"
          description="KAVERIA connects sales, stock, people and money - so the numbers always agree with each other. Here is what each part does."
        >
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className={buttonStyles()}>
              Try it free for 7 days
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/pricing" className={buttonStyles({ variant: "outline" })}>
              See pricing
            </Link>
          </div>
        </PageHero>

        <section className="mx-auto w-full max-w-6xl space-y-16 px-4 py-16 sm:px-6">
          {GROUPS.map((group) => (
            <div key={group.title} aria-labelledby={`group-${group.title}`}>
              <div className="mb-6 flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg border border-electric-500/25 bg-electric-500/10 text-electric-300">
                  <group.icon className="size-4.5" aria-hidden="true" />
                </span>
                <h2 id={`group-${group.title}`} className="text-2xl font-semibold tracking-tight">
                  {group.title}
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {group.items.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5 transition-colors hover:border-electric-500/35"
                  >
                    <h3 className="mb-1.5 font-display text-sm font-semibold text-mist-100">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-mist-400">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div>
            <div className="mb-6 flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                <Package className="size-4.5" aria-hidden="true" />
              </span>
              <h2 className="text-2xl font-semibold tracking-tight">The platform underneath</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PLATFORM.map(({ icon: Icon, title, body }) => (
                <div key={title} className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
                  <Icon className="mb-3 size-5 text-cyan-400" aria-hidden="true" />
                  <div className="mb-1.5 flex items-center gap-2">
                    <h3 className="font-display text-sm font-semibold text-mist-100">{title}</h3>
                    {title.includes("planned") ? <Badge tone="warning">Planned</Badge> : null}
                  </div>
                  <p className="text-sm leading-relaxed text-mist-400">{body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-ink-600 bg-ink-900/70 p-8 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold">Ready to see it with your own data?</h2>
              <p className="mt-1 text-sm text-mist-400">
                Create a workspace and explore every module free for seven days.
              </p>
            </div>
            <Link href="/register" className={buttonStyles()}>
              Start free trial
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: FileSpreadsheet, label: "CSV exports", text: "Take your data with you - reports and customer exports." },
              { icon: ClipboardList, label: "Audit trail", text: "Important actions are logged for accountability." },
              { icon: Wallet, label: "Money handled precisely", text: "Decimal-safe calculations, validated on the server." },
            ].map(({ icon: Icon, label, text }) => (
              <div key={label} className="flex items-start gap-3 rounded-xl border border-ink-600/70 bg-ink-900/50 p-4">
                <Icon className="mt-0.5 size-4 shrink-0 text-electric-400" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-mist-200">{label}</p>
                  <p className="text-xs text-mist-500">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
