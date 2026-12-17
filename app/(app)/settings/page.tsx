import type { Metadata } from "next";
import Link from "next/link";
import { Building2, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { requestAccountDeletionAction, updateProfileAction } from "@/app/(app)/settings/actions";
import { PageHeader } from "@/components/app/page-header";
import { ChangePasswordForm, DeleteAccountRequestForm, ProfileForm } from "@/components/app/settings-forms";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, locale")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title="Account settings"
        description="Your personal account - separate from the business profile."
        actions={
          <>
            <Link href="/settings/business" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <Building2 className="size-3.5" aria-hidden="true" />
              Business
            </Link>
            <Link href="/settings/security" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Security
            </Link>
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="size-4 text-mist-500" aria-hidden="true" />
            Profile
          </CardTitle>
          <CardDescription>Signed in as {user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={updateProfileAction}
            defaultName={profile?.full_name ?? ""}
            defaultPhone={profile?.phone ?? ""}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="size-4 text-mist-500" aria-hidden="true" />
            Password
          </CardTitle>
          <CardDescription>
            Use a strong password that you do not use on any other site.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm email={user.email ?? ""} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
          <CardDescription>These actions are permanent - read carefully.</CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountRequestForm action={requestAccountDeletionAction} />
        </CardContent>
      </Card>
    </div>
  );
}
