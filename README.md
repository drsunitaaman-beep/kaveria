# KAVERIA

**Business, Simplified.** An all-in-one business management SaaS for grocery stores, retail shops, supermarkets, wholesalers and growing businesses - starting in India, designed for the world.

Built with Next.js 15 (App Router), TypeScript, Tailwind CSS 4, Supabase (PostgreSQL + Auth + Row Level Security).

> **Status: early build.** The application, database schema, security model and documentation are in place. Some integrations (email, AI, WhatsApp, payment gateway) activate only when their credentials are configured - the product works without them and never pretends they are connected. See [What is real today](#what-is-real-today).

---

## 1. Quick start (beginner friendly)

You need:

- **Node.js 20+** (`node -v`) and npm/pnpm
- A free **Supabase** account (database + login)
- Optional: **Git** to version your work (`sudo apt install git` on Linux Mint)

### Step 1 - Install dependencies

```bash
cd kaveria
pnpm install        # or: npm install
```

### Step 2 - Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → sign up (free) → **New project**.
2. Wait for the database to finish provisioning.
3. Open **Project Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server only - **never** share it)

### Step 3 - Create the database tables

The SQL lives in `supabase/migrations/`. The easiest way (no Docker needed):

1. In the Supabase dashboard open **SQL Editor**.
2. Run each file **in order** from `0001_foundation.sql` to `0015_reports.sql` (paste the file, click Run, wait for "Success").
3. If you have the Supabase CLI and a linked project you can instead run `npx supabase db push`.

Each file builds on the previous one - always run them in numeric order on a fresh project.

### Step 4 - Environment variables

```bash
cp .env.example .env.local
```

Open `.env.local` and paste your Supabase URL, anon key and service-role key. Everything else is optional (see the comments in the file).

### Step 5 - Configure authentication

In Supabase → **Authentication**:

- **Providers → Email**: enable Email. Turn on "Confirm email" so addresses are verified.
- **URL Configuration**: Site URL = `http://localhost:3000`; add redirect URLs:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/confirm`
- **Email templates**: for "Confirm signup", point the link to
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
  and for "Reset password" to
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`

### Step 6 - Run it

```bash
pnpm dev
```

Open http://localhost:3000 → **Start free trial** → register → verify email → create your business. You are in.

---

## 2. What is real today

| Area | Status |
| --- | --- |
| Marketing site, pricing, legal drafts | ✅ Built |
| Email/password auth, verification, reset, sessions | ✅ Built (needs Supabase configured) |
| Multi-business workspaces, roles, invitations | ✅ Built |
| Dashboard, inventory, billing (POS), sales, customers, orders, suppliers, expenses, payments, reports, staff, tasks, notifications | ✅ Built |
| Subscription/trial engine (7-day trial, plan catalogue, expiry lock without data loss) | ✅ Built |
| Offline-first billing (IndexedDB queue, idempotent sync, conflict detection) | ✅ Built (PWA static caching) |
| AI Assistant | ✅ Code complete - **activates with `AI_API_KEY` + `AI_MODEL`** |
| Transactional email | ✅ Code complete - **activates with `RESEND_API_KEY` + `EMAIL_FROM`** |
| Payment gateway | ⚠️ Architecture + verified webhook endpoint; **no provider is connected** - no real payments can be collected |
| WhatsApp Business | ⚠️ Planned/integration-ready; **not connected** |
| Automated tests | ✅ 40 unit tests (money, permissions, entitlements, CSV, security helpers) + typecheck. RLS/API tests need a live Supabase (see `SECURITY_TEST_REPORT.md`) |

**Nothing is deployed publicly.** Deployment requires the owner's approval.

---

## 3. What needs an account / may cost money

| Service | Needed for | Cost |
| --- | --- | --- |
| Supabase | Database, auth, storage | Free tier is enough to start; paid tiers for production scale |
| Resend (or similar) | Real email delivery | Free tier exists; domain required for production |
| AI provider (OpenAI-compatible) | AI Assistant | Paid per usage - optional |
| Payment gateway (Razorpay/Stripe...) | Real subscriptions | Transaction fees - required before collecting money |
| WhatsApp Business Platform | WhatsApp orders | Meta charges for messaging - optional |
| Domain name | Production URLs and email identity | Yearly fee |

Nothing is charged during the 7-day trial, and no gateway is connected in this build.

---

## 4. Project structure

```
kaveria/
├── app/
│   ├── (marketing)/          # public site: home, features, pricing, about, contact,
│   │   ├── legal/[slug]/     # privacy, terms, refund, cookies, acceptable use
│   │   └── security/
│   ├── (auth)/               # login, register, forgot/reset password, verify email
│   ├── (app)/                # authenticated workspace
│   │   ├── dashboard/ inventory/ billing/ sales/ customers/ orders/
│   │   ├── suppliers/ expenses/ payments/ reports/ staff/ tasks/
│   │   ├── assistant/ notifications/ subscription/ settings/ onboarding/
│   │   └── accept-invite/
│   ├── api/payments/webhook/  # signed, idempotent payment webhook
│   ├── auth/callback|confirm/ # email link handlers
│   ├── offline/  forbidden.tsx  not-found.tsx  manifest.ts  icon.svg
├── components/
│   ├── ui/                   # design system (button, card, input, alert, badge...)
│   ├── marketing/  auth/  app/  pwa/
├── lib/
│   ├── supabase/             # browser / server / admin / middleware clients
│   ├── auth.ts               # session, business context, permissions, guards
│   ├── permissions.ts        # role → permission matrix
│   ├── money.ts              # integer-paise money math
│   ├── subscription.ts       # trial & entitlement logic
│   ├── offline/queue.ts      # IndexedDB offline bills
│   ├── ai.ts  email.ts  rate-limit.ts  csv.ts  plans.ts  validation/
├── supabase/migrations/      # 0001 → 0015 (schema, RLS, functions, storage)
├── tests/                    # Vitest unit tests
├── content/legal.ts          # legal document drafts
└── docs: README · SECURITY · ARCHITECTURE · DATABASE_SCHEMA · BACKUP_AND_RECOVERY ·
    INCIDENT_RESPONSE · SECURITY_TEST_REPORT
```

---

## 5. Scripts

```bash
pnpm dev          # start the dev server
pnpm build        # production build
pnpm start        # run the production build
pnpm typecheck    # TypeScript, strict
pnpm test         # Vitest unit tests
```

---

## 6. Key design rules (why the code looks like this)

1. **The browser is never trusted.** Sale totals, stock and invoice numbers are computed inside a PostgreSQL transaction (`create_sale`). The client sends product ids and quantities - never prices.
2. **Money is integer paise.** No floating-point rupees anywhere in storage or calculation (`lib/money.ts`).
3. **Tenant isolation is in the database.** Every business table has RLS policies checked against your membership (`supabase/migrations/0008_rls.sql`). Hiding a button is never the security boundary.
4. **Honest integrations.** Without credentials: contact form says email is not configured; AI assistant says it is not set up; payment buttons explain no gateway is connected. No fake successes.
5. **Expiry never deletes.** Trial/subscription expiry locks features; data is preserved and restored on renewal.

Read `SECURITY.md` before changing anything auth-related, and `DATABASE_SCHEMA.md` before touching the SQL.

---

## 7. Going to production (checklist)

- [ ] Supabase project + migrations applied
- [ ] Auth email templates and redirect URLs configured
- [ ] Email provider verified with SPF/DKIM/DMARC
- [ ] Payment gateway configured and webhook secret set
- [ ] Legal documents reviewed by a qualified Indian lawyer
- [ ] Backups and recovery tested (see `BACKUP_AND_RECOVERY.md`)
- [ ] RLS and auth tests run against a staging project
- [ ] Domain, HTTPS, and the owner's explicit approval to deploy

KAVERIA is a real product under construction - not a demo. Every claim in this repository should be verifiable in the code or the test report.
