# KAVERIA Database Schema

PostgreSQL (Supabase). All migrations live in `supabase/migrations/` and must be applied in numeric order. This document explains what exists and why - the SQL is the source of truth.

## Conventions

- **ids**: `uuid` (gen_random_uuid)
- **money**: `bigint` integer **paise** (₹1 = 100 paise) - never floats
- **quantities**: `numeric(12,3)` (1.5 kg of rice is a real thing)
- **timestamps**: `timestamptz` with `now()` defaults
- **tenant column**: every business record has `business_id references businesses(id) on delete cascade`
- **composite FKs**: child rows reference `(parent_id, business_id)` so a record can never point at another business's parent
- **RLS**: enabled on every table. No policy = no access.

## Enums

`member_role` (owner, manager, cashier, staff) · `member_status` · `product_status` · `stock_movement_type` (opening, sale, sale_cancel, purchase, purchase_cancel, return, damage, adjustment) · `sale_status` · `payment_method` (cash, upi, card, bank_transfer, other) · `payment_direction` (received, paid) · `order_type` · `order_status` · `purchase_status` · `plan_id` (normal, pro, expert) · `subscription_status` (trialing, active, payment_pending, cancelled, expired) · `task_status` · `task_priority` · `notification_type` · `email_status`

## Tables

### Identity & tenancy (`0002`)

| Table | Purpose | Notes |
| --- | --- | --- |
| `profiles` | One row per auth user | Auto-created by trigger on `auth.users` |
| `businesses` | Tenant boundary | Slug, currency, timezone, GSTIN, invoice prefix, tax %, tax inclusive |
| `business_members` | User ↔ business + role | Unique (business, user); trigger guarantees at least one owner |
| `business_invitations` | Email invites | 64-hex token, 7-day expiry, one pending per email/business |

### Inventory (`0003`)

| Table | Purpose |
| --- | --- |
| `product_categories` | Per-business categories (unique name) |
| `suppliers` | Supplier profile + opening balance |
| `products` | Name, SKU, barcode, prices, stock, low-stock threshold, archive status |
| `stock_movements` | **Append-only** ledger of every stock change (delta, after, type, reference, actor) |
| `supplier_purchases` | Purchase header (draft → received/cancelled) |
| `supplier_purchase_items` | Lines with generated `line_total_paise` |
| `supplier_payments` | Money paid to suppliers |

Unique indexes: SKU and barcode per business (case-insensitive SKU). Stock is `>= 0`.

### Sales & CRM (`0004`)

| Table | Purpose |
| --- | --- |
| `customers` | Profile, notes, outstanding balance (maintained by functions) |
| `invoice_counters` | Per-business invoice sequence (locked inside `create_sale`) |
| `sales` | Invoice, subtotal/discount/tax/total/paid/due, status, cancellation info, **`client_id` idempotency key** |
| `sale_items` | Price/name snapshots at sale time |
| `sale_payments` | Split payments per sale |
| `sale_refunds` | Refund records (amount, reason, restocked flag) |
| `orders` / `order_items` / `order_events` | Pickup/delivery orders; events written by a trigger |

Constraints: `unique (business_id, client_id)`, `unique (business_id, invoice_number)`, `paid + due = total`.

### Finance & operations (`0005`)

`expense_categories`, `expenses` (category snapshot, paid flag, method), `payments` (money ledger: direction, method, customer/supplier/sale/expense links), `tasks` (assignee must be an active member - trigger), `notifications` (per user inbox).

### Billing (`0006`)

`subscriptions` (plan, status, trial end, period end, cancel flag, provider ids; **one open subscription per business** via partial unique index), `subscription_events` (history), `subscription_payments` (unique provider payment id), `payment_webhook_events` (unique provider + event id → replay-safe webhooks).

### Audit & email (`0007`)

`audit_logs` - append-only: actor, action, entity, minimal metadata. `email_events` - delivery log without secrets.

## Key functions

| Function | Type | What it guarantees |
| --- | --- | --- |
| `is_business_member`, `business_role`, `has_business_role` | definer helpers | RLS without recursion; execute granted to authenticated only |
| `business_has_access` | definer | Trial or paid period still valid |
| `create_business_with_owner` | definer RPC | Business + owner membership + 7-day trial + invoice counter + default categories in one transaction |
| `accept_invitation` | definer RPC | Token, expiry, email match, membership upsert |
| `create_sale` | definer RPC | Full billing transaction with idempotency, stock locks, server prices, expected-total conflict check, audit |
| `cancel_sale`, `refund_sale` | definer RPC | Reverses stock/dues safely with reasons |
| `adjust_stock` | definer RPC | Audited manual stock changes only |
| `receive_supplier_purchase` | definer RPC | Draft → received with stock movements |
| `record_customer_payment` / `record_supplier_payment` | definer RPC | Ledger entry + balance update, overpayments rejected |
| `dashboard_summary`, `sales_report`, `supplier_balances` | definer read RPCs | Aggregates computed in the DB, timezone-correct, membership checked |
| `log_audit`, `log_opening_stock`, `audit_row_change`, `guard_direct_stock_update`, `protect_last_owner`, `log_order_status_change`, `validate_task_assignee` | triggers | Invariants that cannot be bypassed from the client |

All SECURITY DEFINER functions: `set search_path = public`, check `auth.uid()` and business role themselves, and are not executable by `anon`.

## RLS summary

| Data | Read | Write |
| --- | --- | --- |
| Business profile | Members | Update: owner/manager · Delete: owner |
| Members / invitations | Members (self row too) | Owner (roles/removal), owner+manager (invites) |
| Products, categories, suppliers | Members | Owner/manager (delete products/suppliers: owner) |
| Sales and their children | Members | **Only through functions** |
| Stock movements | Members | **Only through functions** |
| Customers | Members | Owner/manager/cashier (delete: owner/manager) |
| Orders | Members | Owner/manager/cashier |
| Expenses | Owner/manager | Owner/manager |
| Payments ledger | Owner/manager | **Only through functions** |
| Tasks | Members | Managers; assignee can update own task |
| Notifications | Own rows | Own rows (mark read) |
| Subscriptions | Members | **Service role only** (webhook) |
| Subscription history/payments | Owner | Service role only |
| Audit logs | Owner/manager | No client writes |
| Email events | Own rows | No client writes |
| `payment_webhook_events` | No one | Service role only |

Anonymous visitors have no privileges on business tables (`revoke all ... from anon`).

## Storage

Bucket `product-images` (private): objects under `<business_id>/...`, 5 MB limit, images only. Policies check business membership and role using a safe UUID cast.

## Applying changes

- New project: run `0001` → `0015` in the Supabase SQL editor, in order.
- With the Supabase CLI: `npx supabase db push` (linked project).
- Never edit an applied migration in production; add a new numbered file instead.
