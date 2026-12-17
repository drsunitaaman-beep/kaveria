import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Building2, ShieldCheck, Sparkles } from "lucide-react";
import { getBusinessContext, requireUser } from "@/lib/auth";
import { CreateBusinessForm } from "@/components/app/create-business-form";

export const metadata: Metadata = { title: "Create your business" };

const STEPS = [
  {
    icon: Building2,
    title: "Your workspace",
    text: "A private space for your shop's products, bills and customers.",
  },
  {
    icon: Sparkles,
    title: "7-day free trial",
    text: "Every feature unlocked. No payment details needed.",
  },
  {
    icon: ShieldCheck,
    title: "Isolated by design",
    text: "Your data is separated from every other business at the database level.",
  },
];

export default async function OnboardingPage() {
  await requireUser();

  const context = await getBusinessContext();
  if (context) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-electric-400">Welcome</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Let&apos;s set up your business
        </h1>
        <p className="max-w-xl text-mist-400">
          You are one step away from your workspace. Create your business to start the
          7-day free trial - no payment details required.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3 rounded-xl border border-ink-600 bg-ink-850/70 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-electric-500/10 text-electric-300">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-medium text-mist-100">{title}</p>
                <p className="text-sm text-mist-400">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-ink-600 bg-ink-850/70 p-6">
          <h2 className="mb-1 text-lg font-semibold">Create your business</h2>
          <p className="mb-5 text-sm text-mist-400">
            You will become the owner. Staff and roles can be added later.
          </p>
          <CreateBusinessForm />
        </div>
      </div>
    </div>
  );
}
