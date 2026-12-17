# KAVERIA Architecture

## 1. Overview

```
Browser (React 19 / Next.js App Router, PWA)
   │  server actions + RSC payloads (never raw SQL, never secrets)
   ▼
Next.js server (Node runtime)
   │  lib/auth.ts guards → Supabase server client (user JWT, RLS applies)
   ▼
Supabase
   ├── PostgreSQL  ── RLS on every business table
   │                  SECURITY DEFINER functions = billing/stock transactions
   ├── Auth         ── email/password, sessions in HttpOnly cookies
   └── Storage      ── private product images, per-business folders
```

Every read and write goes through this path. The browser never receives a service key, and the server never trusts a number calculated by the browser.

## 2. Multi-tenancy

- A **business** is the tenant boundary. Every business record carries `business_id`.
- A user can belong to many businesses (`business_members`), each with a role: `owner`, `manager`, `cashier`, `staff`.
- The active business is chosen by the `kaveria_biz` HttpOnly cookie - but the value is always re-checked against real memberships before use.
- **PostgreSQL Row Level Security** is the final boundary: even a forged API call with a stolen JWT returns only rows the member may see. Policies use SECURITY DEFINER helpers (`is_business_member`, `has_business_role`) with a pinned `search_path`.

## 3. Authorization layers

1. **Middleware** (`lib/supabase/middleware.ts`) - refreshes the session, redirects anonymous users away from private routes.
2. **Page guards** (`requireBusiness({ permission })`) - checks membership, role and subscription in the server component; `forbidden()` renders a 403.
3. **Action guards** (`actionContext(permission)`) - every server action re-checks before writing.
4. **Database** - RLS policies and role checks *inside* SECURITY DEFINER functions (a function that bypasses RLS verifies the caller itself).

Permissions are a single matrix in `lib/permissions.ts` so the UI, the server and the tests agree.

## 4. Money

- Stored and calculated as **integer paise** (`bigint` in SQL, `number` in TS).
- `lib/money.ts` implements line totals, bill totals (tax inclusive/exclusive), discounts and change - unit tested.
- The SQL billing function recomputes everything from stored prices with `round()` (half away from zero, the Indian invoice convention).

## 5. Billing transaction

`create_sale()` (SQL, `0010_sales_functions.sql`) in one transaction:

1. checks membership + role + subscription access
2. returns the existing sale if `(business_id, client_id)` was already used (idempotency)
3. locks products `FOR UPDATE` in deterministic order (no deadlocks)
4. validates stock and computes line/bill totals from **database prices**
5. rejects the sale if an offline client's expected total no longer matches (never silently re-prices)
6. increments the per-business invoice counter (row lock)
7. inserts sale, items, payments, stock movements and updates product stock
8. adds any unpaid amount to the customer's outstanding balance
9. writes an audit entry

Any error rolls everything back. The same pattern applies to `cancel_sale`, `refund_sale`, `adjust_stock`, `receive_supplier_purchase`, `record_customer_payment` and `record_supplier_payment`.

## 6. Offline-first

- Service worker (`public/sw.js`) caches only the offline fallback and hashed static assets - never authenticated HTML.
- Bills created while offline are kept in **IndexedDB** (`lib/offline/queue.ts`) with their idempotency key and the total shown to the customer.
- When the connection returns, queued bills replay through `create_sale`. Duplicate creation is impossible; if prices changed the bill is flagged **"needs review"** instead of being adjusted silently.
- Signing out clears the local queue on that device.

## 7. Subscriptions

`lib/subscription.ts` derives an entitlement (`trial`, `active`, `expired`, `payment_pending`, `cancelled`) from the subscription row. The database function `business_has_access()` applies the same rule when billing. Activation happens only through the signed payment webhook (`app/api/payments/webhook/route.ts`), never from the browser.

## 8. AI assistant

`lib/ai.ts` calls an OpenAI-compatible endpoint server-side. The business snapshot is built from authorised queries, bounded in size, and the model is instructed to answer only from it. The key never reaches the client; missing configuration is shown honestly.

## 9. Email

`lib/email.ts` posts to the Resend HTTP API. Every caller handles the `not_configured` result explicitly. Auth emails (verification, reset) are sent by Supabase's own mailer, configured in the Supabase dashboard.

## 10. Error handling and states

- Pages: `loading.tsx`, `error.tsx`, `forbidden.tsx`, `not-found.tsx`.
- Empty states on every list; no fake numbers anywhere.
- Server actions return typed results; Postgres error codes are mapped to safe messages (`lib/validation/errors.ts`), never raw database errors.

## 11. Deliberate non-goals (for now)

- Real payment provider adapter (needs an account and keys)
- WhatsApp message processing (needs Meta approval and credentials)
- Background jobs / email retry queue (needs a queue service)
- Multi-region deployment
