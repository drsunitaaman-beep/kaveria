import type { Metadata } from "next";
import { MailCheck } from "lucide-react";
import { AuthHeading } from "@/components/auth/auth-heading";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage() {
  return (
    <>
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-electric-500/10 text-electric-300">
        <MailCheck className="size-6" aria-hidden="true" />
      </div>
      <AuthHeading
        title="Verify your email"
        description="Open the verification link we emailed you to activate your account."
      />
      <Alert tone="info" className="mb-5">
        Links expire for your security. If yours has expired, request a fresh one below.
      </Alert>
      <ResendVerificationForm />
    </>
  );
}
