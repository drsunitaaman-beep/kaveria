import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, HeartHandshake, ShieldCheck, Store } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { PageHero } from "@/components/marketing/page-hero";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description:
    "KAVERIA is building an all-in-one business management platform for retail, grocery and wholesale businesses - starting in India, designed for the world.",
};

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Trust is earned in details",
    body: "Every paisa counted correctly, every permission checked, every important action recorded. Reliability is the product.",
  },
  {
    icon: Store,
    title: "Built for real shops",
    body: "Designed around how Indian retail actually works - busy counters, thin margins, intermittent internet, and owners who wear many hats.",
  },
  {
    icon: Compass,
    title: "Clarity over clutter",
    body: "A premium interface should make decisions easier, not louder. We remove noise until what matters is obvious.",
  },
  {
    icon: HeartHandshake,
    title: "Your data is yours",
    body: "You can export your data and understand exactly what we store. No dark patterns, no hostage-taking.",
  },
];

export default function AboutPage() {
  return (
    <>
      <MarketingHeader />
      <main id="main-content" className="flex-1">
        <PageHero
          eyebrow="About"
          title="Business software should feel effortless"
          description="KAVERIA is an all-in-one business management platform for shops, wholesalers and growing companies. We are building it around one belief: the tools that run a business should be as dependable and as clear as a good ledger."
        />

        <section className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-5">
            <h2 className="text-2xl font-semibold tracking-tight">Why KAVERIA exists</h2>
            <p className="leading-relaxed text-mist-400">
              Most small businesses run on a mix of notebooks, spreadsheets and
              disconnected apps. Stock lives in one place, bills in another, and
              customer dues in someone&apos;s memory. When the numbers disagree,
              the owner pays for it.
            </p>
            <p className="leading-relaxed text-mist-400">
              KAVERIA connects everything into one workspace: a sale updates
              stock, a purchase updates supplier balances, a payment updates the
              customer ledger. One source of truth, from the counter to the
              report.
            </p>
            <p className="leading-relaxed text-mist-400">
              We start with India&apos;s grocery stores, retail shops,
              supermarkets and wholesalers - and design the platform to extend to
              other industries and markets over time.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/register" className={buttonStyles()}>
                Start free trial
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" className={buttonStyles({ variant: "outline" })}>
                Talk to us
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {VALUES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
                <Icon className="mb-3 size-5 text-cyan-400" aria-hidden="true" />
                <h3 className="mb-1.5 font-display text-sm font-semibold text-mist-100">{title}</h3>
                <p className="text-sm leading-relaxed text-mist-400">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-ink-600/50 bg-ink-900/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="mb-8 text-2xl font-semibold tracking-tight">Who we build for</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Grocery & kirana", body: "Fast counter billing, loose items and low-stock alerts." },
                { title: "Retail shops", body: "SKUs, barcodes, customers and daily sales clarity." },
                { title: "Supermarkets", body: "Larger catalogues, staff roles and reliable reports." },
                { title: "Wholesalers", body: "Credit customers, supplier balances and bulk orders." },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-ink-600 bg-ink-850/60 p-5">
                  <h3 className="mb-1 font-display text-sm font-semibold text-mist-100">{item.title}</h3>
                  <p className="text-sm text-mist-400">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
