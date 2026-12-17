import type { Metadata } from "next";
import { UserCog } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { can, ROLE_DESCRIPTIONS, ROLE_LABELS, type Role } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { inviteStaffAction, removeMemberAction, updateMemberRoleAction } from "@/app/(app)/staff/actions";
import { PageHeader } from "@/components/app/page-header";
import { InviteStaffForm, RemoveMemberButton, RoleForm } from "@/components/app/staff-forms";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage() {
  const context = await requireBusiness({ permission: "staff:view" });
  const supabase = await createClient();
  const isOwner = context.membership.role === "owner";
  const canInvite = can(context.membership.role, "business:manage_staff");

  const [{ data: members }, { data: invitations }] = await Promise.all([
    supabase
      .from("business_members")
      .select("id, role, status, created_at, user_id, profiles(full_name)")
      .eq("business_id", context.business.id)
      .eq("status", "active")
      .order("created_at"),
    supabase
      .from("business_invitations")
      .select("id, email, role, expires_at, created_at")
      .eq("business_id", context.business.id)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
  ]);

  const rows = (members ?? []) as unknown as Array<{
    id: string;
    role: Role;
    status: string;
    created_at: string;
    user_id: string;
    profiles: { full_name: string | null } | null;
  }>;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Staff" description="Team members, roles and invitations." />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <section aria-label="Team members" className="overflow-hidden rounded-[var(--radius-card)] border border-ink-600">
            {rows.length === 0 ? (
              <EmptyState icon={<UserCog />} title="No team members" />
            ) : (
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Team members</caption>
                <thead className="bg-ink-850 text-xs uppercase tracking-wider text-mist-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Member</th>
                    <th scope="col" className="px-4 py-3 font-medium">Joined</th>
                    <th scope="col" className="px-4 py-3 font-medium">Role</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-700 bg-ink-900/40">
                  {rows.map((member) => (
                    <tr key={member.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-mist-100">
                          {member.profiles?.full_name || "Team member"}
                          {member.user_id === context.user.id ? (
                            <Badge tone="brand" className="ml-2">You</Badge>
                          ) : null}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-mist-400">
                        {formatDate(member.created_at, { dateStyle: "medium" })}
                      </td>
                      <td className="px-4 py-3">
                        {isOwner && member.user_id !== context.user.id ? (
                          <RoleForm
                            action={updateMemberRoleAction.bind(null, member.id)}
                            memberId={member.id}
                            currentRole={member.role}
                            disabled={false}
                          />
                        ) : (
                          <Badge tone={member.role === "owner" ? "brand" : "neutral"}>
                            {ROLE_LABELS[member.role]}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isOwner && member.user_id !== context.user.id ? (
                          <RemoveMemberButton action={removeMemberAction.bind(null, member.id)} />
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {(invitations ?? []).length > 0 ? (
            <section aria-label="Pending invitations" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
              <h2 className="mb-3 font-display text-sm font-semibold text-mist-100">Pending invitations</h2>
              <ul className="divide-y divide-ink-700">
                {((invitations ?? []) as { id: string; email: string; role: Role; expires_at: string }[]).map((invite) => (
                  <li key={invite.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="text-mist-300">{invite.email}</span>
                    <span className="flex items-center gap-2">
                      <Badge tone="neutral">{ROLE_LABELS[invite.role]}</Badge>
                      <span className="text-xs text-mist-500">
                        expires {formatDate(invite.expires_at, { dateStyle: "medium" })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="space-y-5">
          <section aria-labelledby="invite-staff" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
            <h2 id="invite-staff" className="mb-1 font-display text-sm font-semibold text-mist-100">
              Invite a team member
            </h2>
            <p className="mb-4 text-xs text-mist-500">
              Invitations expire after 7 days. The person must sign up with the same email.
            </p>
            {canInvite ? (
              <InviteStaffForm action={inviteStaffAction} />
            ) : (
              <p className="text-sm text-mist-400">Your role cannot invite staff.</p>
            )}
          </section>

          <section aria-labelledby="role-guide" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-5">
            <h2 id="role-guide" className="mb-3 font-display text-sm font-semibold text-mist-100">Role guide</h2>
            <dl className="space-y-2.5">
              {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
                <div key={role}>
                  <dt className="text-sm font-medium text-mist-200">{ROLE_LABELS[role]}</dt>
                  <dd className="text-xs text-mist-500">{ROLE_DESCRIPTIONS[role]}</dd>
                </div>
              ))}
            </dl>
          </section>

          {!isOwner ? (
            <Alert tone="info">
              Only the owner can change roles or remove members. Managers can invite staff.
            </Alert>
          ) : null}
        </div>
      </div>
    </div>
  );
}
