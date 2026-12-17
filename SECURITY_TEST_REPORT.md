# Security Test Report

**Date:** 2026-12-17 · **Build:** KAVERIA foundation, verified against a live Supabase project.

This report says exactly which checks passed and which are still needed. Nothing here should be read as "KAVERIA is secure" - it is the current evidence.

## 1. Executed and passing

| Check | Command | Result |
| --- | --- | --- |
| TypeScript strict typecheck | `pnpm exec tsc --noEmit` | ✅ 0 errors |
| Unit tests (Vitest) | `pnpm test` | ✅ 5 files, 40 tests |
| Production build | `pnpm build` | ✅ All routes compiled |
| Live tenant-isolation and billing tests | `node scripts/verify-security.mjs` | ✅ **15/15 checks** |

### Live database checks (real Supabase project, fictional test users, cleaned up afterwards)

1. ✅ Owner can create a business through the authorised RPC.
2. ✅ Owner can create a product.
3. ✅ **User B cannot read User A's products** (RLS returns zero rows).
4. ✅ **User B cannot update User A's product** (RLS affects zero rows).
5. ✅ User B cannot read A's dashboard summary (RPC raises permission denied, HTTP 403).
6. ✅ Direct stock edits are blocked by the guard trigger - stock changes only through audited functions.
7. ✅ `adjust_stock` works and writes the ledger entry.
8. ✅ `create_sale` succeeds with the expected total.
9. ✅ Stock decreases exactly by the sold quantity.
10. ✅ **Replaying the same bill (same client id) returns the same sale** - no duplicate.
11. ✅ **Overselling is rejected with no partial write** (stock unchanged).
12. ✅ **A price change between offline bill and sync is detected and rejected** - never silently re-priced.
13. ✅ Anonymous visitors cannot read business tables (HTTP 401).
14. ✅ Anonymous visitors cannot execute the sale function (HTTP 401).
15. ✅ A user cannot add themselves to another business's membership (HTTP 403).

### Unit test coverage (pure logic)

- **Money** (`tests/money.test.ts`): rupee parsing, half-away rounding, decimal quantities, discounts, inclusive/exclusive tax, change, invalid bills.
- **Entitlements** (`tests/subscription.test.ts`): trial, expiry, active periods, cancellation-until-period-end, payment pending, invalid dates.
- **Permissions** (`tests/permissions.test.ts`): owner/manager/cashier/staff boundaries.
- **CSV security** (`tests/csv.test.ts`): quoting and spreadsheet formula-injection neutralisation.
- **Security helpers** (`tests/security-helpers.test.ts`): rate limiter, PostgREST filter sanitisation.

## 2. Still required before launch

1. **Browser auth flows:** register → verify email → login → logout → forgot password → reset → change password (run after the email/SMTP setup is finalised).
2. **Payment webhook:** unsigned request → 401; replayed event id → duplicate acknowledged with no second payment row. Requires a configured `PAYMENT_WEBHOOK_SECRET`.
3. **In-app role checks:** staff sees 403 on `/expenses`; cashier cannot export customer data (verify manually in the browser).
4. **Dependency audit:** `pnpm audit` on a networked machine; keep Next.js patched.
5. **Email and AI integrations:** test with real provider keys once configured.
6. **External penetration test** (recommended for a paid product; none is claimed).

## 3. Known limitations (by design, documented)

- In-memory rate limiting is per server instance (`SECURITY.md`).
- Legal documents are drafts pending Indian legal review.
- The payment gateway and WhatsApp integration are not connected (the architecture exists).
- Owner account password strength is the owner's responsibility - change the initial password.

## 4. Re-run before launch

```bash
pnpm exec tsc --noEmit && pnpm test && pnpm build
node scripts/verify-security.mjs
```
