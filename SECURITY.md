# KAVERIA Security

This document describes the security model, what is implemented, what is verified, and what is honestly not.

## 1. Threat model (short)

Assets: business records, customer/staff personal data, money values, account sessions, provider secrets.
Adversaries: a curious authenticated user of another business, a malicious staff member, a stolen session, bots abusing public forms, a compromised dependency, mistakes in financial logic.

## 2. Tenant isolation

- Every business row has `business_id`; every child FK is composite `(id, business_id)` so cross-tenant references are impossible at the constraint level.
- RLS is enabled on **all** tables. Policies check real memberships through SECURITY DEFINER helpers with pinned `search_path`.
- Anonymous role has no table privileges.
- The active business cookie is validated against actual memberships (`switchBusinessAction`, `getBusinessContext`).

## 3. Authorization

- Role matrix in `lib/permissions.ts` (owner, manager, cashier, staff).
- Every private page passes through `requireBusiness({ permission })`; every server action through `actionContext(permission)`; the database enforces its own role checks inside functions and RLS.
- Sensitive areas: expenses and the payments ledger are owner/manager; subscription history is owner-only; role changes are owner-only; audit logs are owner/manager.

## 4. Input validation and query safety

- Zod schemas on every form and server action (`lib/validation/`).
- All SQL access is parameterised through Supabase/PostgREST - no string-built SQL.
- Search terms are sanitised before being embedded in PostgREST filters (`sanitizeSearchTerm`) to prevent filter injection.
- Uploads: private bucket, MIME allow-list (png/jpeg/webp), 5 MB limit, per-business path.
- CSV exports quote cells and neutralise spreadsheet formula injection (`lib/csv.ts`).
- Request size: contact message ≤5,000 chars, sale ≤200 items, AI question ≤1,000 chars, webhook body ≤1 MB.

## 5. Financial integrity

- Integer paise only; totals recomputed server-side inside a transaction.
- Prices are never accepted from the browser.
- Stock locked `FOR UPDATE`; deterministic lock order prevents deadlocks.
- Idempotency: `(business_id, client_id)` for sales; `(provider, event_id)` and unique provider payment ids for billing webhooks.
- Offline bills whose total changed are rejected for review - never silently re-priced.
- Stock updates are blocked outside the audited functions (guard trigger).

## 6. Authentication and sessions

- Supabase Auth (GoTrue) with email verification; passwords are hashed by the provider and are never stored or logged by KAVERIA.
- Sessions in HttpOnly cookies managed by `@supabase/ssr`; server code always uses `getUser()` (validated JWT), never trusting `getSession()` alone.
- Password reset uses one-time email links; the reset form requires the recovery session.
- Rate limiting: Supabase's auth rate limits + our in-memory limiter for contact/AI actions.
- Sign out everywhere (`scope: global`) available in Security settings.
- Password change verifies the current password first.

## 7. Secrets

- `.env.local` only; `.env.example` documents every variable with no real values.
- Service-role key used only in `lib/supabase/admin.ts` (server-only module) and the payment webhook.
- AI, email, WhatsApp and payment keys are read server-side only. `NEXT_PUBLIC_*` holds nothing sensitive.
- If a key leaks: rotate it in the provider dashboard immediately (see INCIDENT_RESPONSE.md).

## 8. Headers and transport

`next.config.ts` sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` and HSTS in production. Cookies are `HttpOnly`, `SameSite=Lax`, `Secure` in production. HTTPS is required in production (set by the hosting platform).

## 9. Logging

Audit logs record who did what and when (ids only). Never logged: passwords, tokens, keys, full payment credentials, row contents containing customer data. Provider errors log only status codes.

## 10. Rate limiting - known limitation

The limiter (`lib/rate-limit.ts`) is per server instance. A single-instance or low-traffic deployment is fine; scaled/serverless deployments should move it to a durable store. This is documented rather than hidden.

## 11. What is NOT yet verified

- RLS policies have been written and reviewed but **not executed against a live database in this environment** (no PostgreSQL available here). They must be tested on a staging Supabase project - see `SECURITY_TEST_REPORT.md`.
- No third-party penetration test or certification exists. No compliance certification is claimed.

## 12. Responsible disclosure

Report vulnerabilities through the contact page with the subject "Security". Do not access or modify other users' data while investigating. Verified issues are fixed before details are shared publicly.
