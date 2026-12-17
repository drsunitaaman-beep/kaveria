import type { Metadata } from "next";
import { Building2, Clock, LifeBuoy, ShieldAlert } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { PageHero } from "@/components/marketing/page-hero";
import { ContactForm } from "@/components/marketing/contact-form";
import { isEmailConfigured } from "@/lib/email";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the KAVERIA team about the product, pricing, security or support.",
};

export default function ContactPage() {
  const emailConfigured = isEmailConfigured();

  const channels = [
    {
      icon: LifeBuoy,
      title: "Product & support",
      body: "Questions about using KAVERIA, your workspace or your data.",
    },
    {
      icon: Building2,
      title: "Plans & business",
      body: "PRO and EXPERT plans, multiple businesses or partnership enquiries.",
    },
    {
      icon: ShieldAlert,
      title: "Security",
      body: "Report a vulnerability or a suspicious account activity.",
    },
    {
      icon: Clock,
      title: "Response time",
      body: "We reply during business hours. Urgent security reports are prioritised.",
    },
  ];

  return (
    <>
      <MarketingHeader />
      <main id="main-content" className="flex-1">
        <PageHero
          eyebrow="Contact"
          title="Talk to the KAVERIA team"
          description="Whether you run a shop, manage several businesses, or found something that looks wrong - we want to hear from you."
        />

        <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-4">
            {channels.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex items-start gap-4 rounded-xl border border-ink-600 bg-ink-850/60 p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-electric-500/10 text-electric-300">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-mist-100">{title}</p>
                  <p className="text-sm text-mist-400">{body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-ink-600 bg-ink-850/70 p-6 sm:p-8">
            <h2 className="mb-1 text-xl font-semibold">Send us a message</h2>
            <p className="mb-6 text-sm text-mist-400">
              {emailConfigured
                ? "We usually respond within one business day."
                : "The message form is ready; email delivery activates once the deployment's email service is configured."}
            </p>
            <ContactForm />
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
