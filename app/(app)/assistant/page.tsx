import type { Metadata } from "next";
import { requireBusiness } from "@/lib/auth";
import { isAiConfigured } from "@/lib/ai";
import { PageHeader } from "@/components/app/page-header";
import { AssistantChat } from "@/components/app/assistant-chat";

export const metadata: Metadata = { title: "AI Assistant" };

export default async function AssistantPage() {
  const context = await requireBusiness({ permission: "assistant:use" });
  const configured = isAiConfigured();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="AI Assistant"
        description={`${context.business.name} · ask questions about your business in your language.`}
      />
      <AssistantChat configured={configured} />
      <p className="mt-3 text-xs text-mist-500">
        The assistant only reads a summary of your business data and is rate limited. It cannot
        change prices, stock or payments - those actions always require the owner in the app.
      </p>
    </div>
  );
}
