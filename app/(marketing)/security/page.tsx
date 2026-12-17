import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Database,
  EyeOff,
  FileLock2,
  KeyRound,
  Lock,
  ServerCog,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { PageHero } from "@/components/marketing/page-hero";
import { Alert } from "@/components/ui/alert";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Security",
  description:
    "How KAVERIA protects business data: tenant isolation, row-level security, server-side validation, audit logging and secrets management.",
};

const PILLARS = [
  {
    icon: Database,
    title: "Tenant isolation in the database",
    body: "Every business record belongs to exactly one business. PostgreSQL Row Level Security policies check membership on every query - a business can never read another business's rows, even if an API is called directly.",
  },
  {
    icon: UserCheck,
    title: "Role-based access",
    body: "Owner, Manager, Cashier and Staff roles with server-enforced permissions. Sensitive actions (prices, stock adjustments, payments, exports, staff changes) verify permission on the server - hiding a button is never the protection.",
  },
  {
    icon: ServerCog,
    title: "Server-side validation",
    body: "Prices, discounts, taxes, totals and stock changes are recalculated on the server with Zod validation. The browser's numbers are treated as suggestions at most.",
  },
  {
    icon: Lock,
    title: "Money handled exactly",
    body: "Amounts are stored as integer paise - no floating-point rounding errors. Related financial writes use database transactions so a bill and its stock movement succeed or fail together.",
  },
  {
    icon: KeyRound,
    title: "Secrets stay server-side",
    body: "Service keys, payment secrets and AI keys live only in server environment variables. Supabase's service-role key is never bundled into the browser.",
  },
  {
    icon: EyeOff,
    title: "No sensitive logging",
    body: "Passwords, tokens, keys and full payment credentials are never logged. Audit logs record what happened, who did it and when - not secrets.",
  },
  {
    icon: FileLock2,
    title: "Secure by default headers",
    body: "The app ships with strict security headers, a Content Security Policy, HTTPS-only production configuration and HttpOnly, SameSite cookies.",
  },
  {
    icon: ShieldCheck,
    title: "Honest about limits",
    body: "We do not claim certifications we do not have. Security work is tracked, tested (including RLS tests) and documented in the repository's SECURITY.md and SECURITY_TEST_REPORT.md.",
  },
] as const;

export default function SecurityPage() {
  return (
    <>
      <MarketingHeader />
      <main id="main-content" className="flex-1">
        <PageHero
          eyebrow="Security"
          title="Security is a property of the system, not a promise on a page"
          description="KAVERIA holds sales, stock and customer records - data a business cannot afford to lose or leak. This is how we think about protecting it."
        />

        <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
                <Icon className="mb-3 size-5 text-cyan-400" aria-hidden="true" />
                <h2 className="mb-1.5 font-display text-sm font-semibold text-mist-100">{title}</h2>
                <p className="text-sm leading-relaxed text-mist-400">{body}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            <Alert tone="security" title="Reporting a vulnerability">
              If you believe you found a security issue, contact us through the{" "}
              <Link href="/contact" className="text-electric-300 underline">
                contact page
              </Link>{" "}
              with the subject &quot;Security&quot;. Please do not access or modify other
              users&apos; data while investigating. We acknowledge reports, investigate and
              fix verified issues.
            </Alert>
            <Alert tone="info" title="Responsible data practices">
              We collect only the information the service needs, keep customer data isolated
              per business, support export, and never delete business data automatically at
              trial expiry.
            </Alert>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-ink-600 bg-ink-900/70 p-8 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold">Questions about how your data is handled?</h2>
              <p className="mt-1 text-sm text-mist-400">
                Read the Privacy Policy or talk to us directly.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/legal/privacy" className={buttonStyles({ variant: "secondary" })}>
                Privacy Policy
              </Link>
              <Link href="/contact" className={buttonStyles()}>
                Contact us
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
