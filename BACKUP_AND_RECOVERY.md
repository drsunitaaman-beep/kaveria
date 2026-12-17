# Backup & Recovery

Business data cannot be re-created. This is the operational plan for keeping it safe and for the rare cases when something goes wrong.

## 1. What Supabase provides

| Protection | Default | Notes |
| --- | --- | --- |
| Automated daily backups | Free plan: limited retention | Check your project's plan in the dashboard |
| Point-in-time recovery (PITR) | Paid add-on | Recommended before real customer data exists |
| Storage object backups | Separate | Product images live in Storage - back them up too |

**KAVERIA does not claim backups are configured until the owner verifies them in the Supabase dashboard.** Restore tests are the only proof.

## 2. Owner responsibilities (production)

1. Enable the strongest backup level your Supabase plan offers (PITR for a real business).
2. Once a month: download a database dump and export key CSVs from the app (reports, customer export).
3. Store backups encrypted, in a location separate from the primary account, with access limited to the owner.
4. Once a quarter: restore a backup into a **staging** project and check that it opens - an untested backup is not a backup.

Manual dump example (needs the database connection string from Supabase → Settings → Database):

```bash
pg_dump "$SUPABASE_DB_URL" --no-owner --no-privileges -Fc -f kaveria-$(date +%F).dump
# restore into a staging project only:
pg_restore --no-owner --no-privileges -d "$STAGING_DB_URL" kaveria-$(date +%F).dump
```

If `pg_dump` is not installed: `sudo apt install postgresql-client`.

## 3. App-level exports (defence in depth)

The product itself lets a business export its data:

- **Customers CSV** - Customers → Export CSV (permission: customer export)
- **Reports CSV** - Reports → Daily / Products CSV

These are permission-checked and intentionally limited to what a business owns.

## 4. Recovery runbook

### A. Accidental deletion inside the app
- The database uses referential integrity and deletes cascade by design. If rows were deleted recently:
  1. Stop using the workspace (avoid new writes).
  2. Restore the latest backup/PITR snapshot to a **new** Supabase project.
  3. Copy the affected rows/tables back (or point the app at the restored project with the owner's approval).
- Deleted sales are normally *cancelled*, not deleted - check the sale history and audit log first.

### B. Trial/subscription expired
- No restore needed: data is preserved. The owner subscribes and access is restored (`subscription` page).

### C. Suspected account compromise
- Sign out everywhere (Settings → Security), change the password, rotate Supabase keys if the service key may be exposed, review `audit_logs` and Supabase auth logs, follow `INCIDENT_RESPONSE.md`.

### D. Bad deployment
- Every change lives in Git (once initialized). Revert the last commit and redeploy, or roll back the platform deployment. Database migrations are forward-only: write a corrective migration - never edit an applied one.

## 5. Deletion (permanent)

Deletion is never automatic:
1. User requests deletion (Settings → account deletion request, or contact form).
2. KAVERIA verifies identity by email.
3. The user confirms explicitly that they understand it is permanent.
4. The request is recorded; the business data is deleted (or per legal retention, financial records kept for the required period).
5. Backups roll off on their retention schedule.

**No recovery is promised after permanent deletion.** Retention windows are documented in the Privacy Policy draft and must be finalised with legal review.
