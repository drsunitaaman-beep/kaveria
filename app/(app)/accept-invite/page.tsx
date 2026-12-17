import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MailPlus } from "lucide-react";
import { getAuthUser } from "@/lib/auth";
import { acceptInvitationAction } from "@/app/(app)/staff/actions";
import { AcceptInvitationButton } from "@/components/app/staff-forms";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Accept invitation" };

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const user = await getAuthUser();
  if (!user) redirect("/login?next=/accept-invite");
  const { token } = await searchParams;

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-electric-500/10 text-electric-300">
        <MailPlus className="size-6" aria-hidden="true" />
      </div>
      <h1 className="mb-1 font-display text-2xl font-semibold tracking-tight">Join the team</h1>
      <p className="mb-6 text-sm text-mist-400">
        Signed in as <span className="font-medium text-mist-200">{user.email}</span>. The
        invitation must have been sent to this email address.
      </p>

      {token ? (
        <AcceptInvitationButton action={acceptInvitationAction} token={token} />
      ) : (
        <Alert tone="danger" title="Missing invitation">
          This link is incomplete. Ask the business owner to send the invitation again.
        </Alert>
      )}
    </div>
  );
}
