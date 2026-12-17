import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BarChart3,
  Check,
  ClipboardList,
  LayoutDashboard,
  Lock,
  Package,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wallet,
  WifiOff,
} from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "KAVERIA - Business, Simplified.",
};

const MODULES = [
  {
    icon: LayoutDashboard,
    title: "Dashboard",
    description: "Today's sales, low stock, pending orders and outstanding payments at a glance.",
  },
  {
    icon: Package,
    title: "Inventory",
    description: "Products, SKUs, barcodes, stock movements and low-stock alerts - fully auditable.",
  },
  {
    icon: ReceiptText,
    title: "Billing & Sales",
    description: "Fast counter billing with cash, UPI, credit and split payments. Server-validated totals.",
  },
  {
    icon: Users,
    title: "Customers",
    description: "Profiles, purchase history and outstanding balances - only the data you need.",
  },
  {
    icon: ClipboardList,
    title: "Orders",
    description: "Pickup and delivery orders with clear statuses and a complete history.",
  },
  {
    icon: Truck,
    title: "Suppliers",
    description: "Supplier profiles, purchase records and pending balances in one place.",
  },
  {
    icon: Wallet,
    title: "Expenses",
    description: "Track spending by category and understand where the money goes.",
  },
  {
    icon: BarChart3,
    title: "Reports",
    description: "Daily, weekly and monthly reports with CSV export for your accountant.",
  },
];

const VALUE_POINTS = [
  "Multi-business workspaces with strict data isolation",
  "Role-based access for owner, manager, cashier and staff",
  "Decimal-safe money math - every bill is validated on the server",
  "Offline-first billing so the counter keeps working without internet",
];

export default function HomePage() {
  return (
    <>
      <MarketingHeader />

      <main id="main-content" className="flex-1">
        {/* ---------------- Hero ---------------- */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden="true" />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pt-24">
            <div className="animate-fade-up space-y-7">
              <Badge tone="cyan" className="gap-1.5 px-3 py-1 text-xs">
                <Sparkles className="size-3.5" aria-hidden="true" />
                All-in-one business management
              </Badge>

              <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
                Business,
                <br />
                <span className="text-gradient-brand">Simplified.</span>
              </h1>

              <p className="max-w-xl text-lg leading-relaxed text-mist-300">
                KAVERIA brings inventory, billing, customers, orders, suppliers,
                staff and reports into one secure workspace - built for shops,
                wholesalers and growing businesses.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link href="/register" className={buttonStyles({ size: "lg" })}>
                  Start your 7-day free trial
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/features"
                  className={buttonStyles({ variant: "outline", size: "lg" })}
                >
                  Explore features
                </Link>
              </div>

              <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-mist-500">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="size-3.5 text-success-400" aria-hidden="true" />
                  No card required to start
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="size-3.5 text-success-400" aria-hidden="true" />
                  Your data stays yours
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="size-3.5 text-success-400" aria-hidden="true" />
                  Works offline
                </span>
              </p>
            </div>

            {/* Product preview - an honest illustration of the workspace,
                not fake business numbers. */}
            <div className="animate-fade-up [animation-delay:120ms]" aria-hidden="true">
              <div className="glow-electric rounded-2xl">
                <div className="glass overflow-hidden rounded-2xl">
                  <div className="flex items-center gap-2 border-b border-ink-600/60 px-4 py-3">
                    <span className="size-2.5 rounded-full bg-danger-400/70" />
                    <span className="size-2.5 rounded-full bg-warning-400/70" />
                    <span className="size-2.5 rounded-full bg-success-400/70" />
                    <span className="ml-3 rounded-md bg-ink-800 px-2.5 py-1 text-[11px] tracking-wide text-mist-500">
                      kaveria.app / workspace
                    </span>
                  </div>

                  <div className="grid grid-cols-[88px_1fr] gap-0">
                    <div className="space-y-2 border-r border-ink-600/60 p-3">
                      <div className="mb-4 flex items-center gap-2">
                        <div className="size-6 rounded-md bg-gradient-to-br from-electric-400 to-cyan-400" />
                        <div className="h-2 w-10 rounded-full bg-ink-500" />
                      </div>
                      {["h-2 w-12", "h-2 w-10", "h-2 w-14", "h-2 w-9", "h-2 w-11"].map(
                        (cls, i) => (
                          <div
                            key={i}
                            className={`rounded-full bg-ink-600 ${cls} ${i === 0 ? "!bg-electric-500/70" : ""}`}
                          />
                        ),
                      )}
                    </div>

                    <div className="space-y-3 p-4">
                      <div className="flex items-center justify-between">
                        <div className="h-2.5 w-24 rounded-full bg-ink-500" />
                        <div className="h-6 w-16 rounded-md bg-electric-500/80" />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          { icon: Package, label: "Inventory" },
                          { icon: ReceiptText, label: "Billing" },
                          { icon: Users, label: "Customers" },
                          { icon: BarChart3, label: "Reports" },
                        ].map(({ icon: Icon, label }) => (
                          <div
                            key={label}
                            className="flex items-center gap-2 rounded-lg border border-ink-600 bg-ink-850/80 px-3 py-2.5"
                          >
                            <span className="flex size-7 items-center justify-center rounded-md bg-electric-500/15 text-electric-300">
                              <Icon className="size-3.5" />
                            </span>
                            <span className="text-[11px] font-medium text-mist-300">
                              {label}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="rounded-lg border border-ink-600 bg-ink-850/80 p-3">
                        <div className="mb-2.5 flex items-center justify-between">
                          <div className="h-2 w-16 rounded-full bg-ink-500" />
                          <div className="h-2 w-8 rounded-full bg-cyan-500/60" />
                        </div>
                        <div className="flex h-16 items-end gap-1.5">
                          {[35, 55, 40, 70, 52, 84, 62, 92, 74, 100].map((h, i) => (
                            <div
                              key={i}
                              className="flex-1 rounded-sm bg-gradient-to-t from-electric-600/50 to-cyan-400/70"
                              style={{ height: `${h}%` }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- Modules ---------------- */}
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6" aria-labelledby="modules-heading">
          <div className="mb-12 max-w-2xl space-y-3">
            <Badge tone="brand">The platform</Badge>
            <h2 id="modules-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything your business runs on
            </h2>
            <p className="text-mist-400">
              Each module is part of one connected system - a sale updates stock,
              a purchase updates supplier balances, and every report stays accurate.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5 transition-colors hover:border-electric-500/40 hover:bg-ink-800"
              >
                <span className="mb-4 flex size-10 items-center justify-center rounded-lg border border-electric-500/20 bg-electric-500/10 text-electric-300 transition-colors group-hover:border-electric-500/40">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mb-1.5 font-display text-sm font-semibold text-mist-100">
                  {title}
                </h3>
                <p className="text-sm leading-relaxed text-mist-400">{description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- Why KAVERIA ---------------- */}
        <section className="border-y border-ink-600/50 bg-ink-900/40" aria-labelledby="why-heading">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
            <div className="space-y-6">
              <Badge tone="cyan">Built to be trusted</Badge>
              <h2 id="why-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Accuracy and security are not features. They are the foundation.
              </h2>
              <p className="text-mist-400">
                Business data is sensitive. KAVERIA is designed around strict
                tenant isolation, server-side validation and a complete audit
                trail, so one wrong number never becomes a wrong bill.
              </p>
              <ul className="space-y-3">
                {VALUE_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-mist-300">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-500/15 text-success-400">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/security" className={buttonStyles({ variant: "outline" })}>
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  How we protect your data
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: Lock,
                  title: "Isolated workspaces",
                  body: "Row-level security keeps every business's records separate - enforced in the database, not just the UI.",
                },
                {
                  icon: ShieldCheck,
                  title: "Server-validated actions",
                  body: "Prices, totals and stock changes are recalculated on the server. The browser is never trusted.",
                },
                {
                  icon: WifiOff,
                  title: "Offline-first billing",
                  body: "Keep billing during internet outages. Queued transactions sync safely without duplicates.",
                },
                {
                  icon: ClipboardList,
                  title: "Full audit trail",
                  body: "Stock movements, payments and sensitive actions are recorded with who, what and when.",
                },
              ].map(({ icon: Icon, title, body }) => (
                <div key={title} className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/80 p-5">
                  <Icon className="mb-3 size-5 text-cyan-400" aria-hidden="true" />
                  <h3 className="mb-1.5 font-display text-sm font-semibold text-mist-100">{title}</h3>
                  <p className="text-sm leading-relaxed text-mist-400">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- Pricing teaser ---------------- */}
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6" aria-labelledby="pricing-teaser">
          <div className="glass relative overflow-hidden rounded-2xl p-8 sm:p-12">
            <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-electric-500/20 blur-3xl" aria-hidden="true" />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-4">
                <Badge tone="brand">Simple pricing</Badge>
                <h2 id="pricing-teaser" className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  Start free. Pay only for what you need.
                </h2>
                <p className="max-w-xl text-mist-400">
                  Every new business gets a full 7-day free trial - no payment
                  details required. Continue with the NORMAL plan for core business
                  management, or scale into PRO and EXPERT as you grow.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link href="/pricing" className={buttonStyles()}>
                    See plans
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <Link href="/register" className={buttonStyles({ variant: "ghost" })}>
                    Create your business workspace
                  </Link>
                </div>
              </div>
              <div className="rounded-xl border border-ink-600 bg-ink-900/80 p-6">
                <p className="text-xs uppercase tracking-widest text-mist-500">NORMAL plan</p>
                <p className="mt-2 font-display text-4xl font-semibold">
                  ₹200
                  <span className="ml-1 text-base font-normal text-mist-400">/ month</span>
                </p>
                <p className="mt-1 text-sm text-mist-400">or ₹1,000 for 6 months</p>
                <div className="divider-gradient my-4" />
                <p className="text-xs text-mist-500">
                  PRO and EXPERT plans are configured per business. See the pricing page for details.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- Final CTA ---------------- */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">
          <div className="flex flex-col items-center gap-5 rounded-2xl border border-electric-500/20 bg-electric-500/5 px-6 py-14 text-center">
            <h2 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Run your business from one place.
            </h2>
            <p className="max-w-lg text-mist-400">
              Set up your workspace in minutes and try every core feature free
              for seven days.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/register" className={buttonStyles({ size: "lg" })}>
                Start free trial
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/login" className={buttonStyles({ variant: "secondary", size: "lg" })}>
                I already have an account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </>
  );
}
