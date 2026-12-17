"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Minus,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
  UserRound,
} from "lucide-react";
import { computeBillTotals, formatINR, parseRupeesToPaise, type BillTotals } from "@/lib/money";
import { createSaleAction, type SalePayload } from "@/app/(app)/billing/actions";
import {
  enqueueSale,
  listQueuedSales,
  markQueuedSaleConflict,
  removeQueuedSale,
  type QueuedSale,
} from "@/lib/offline/queue";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

export interface PosProduct {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  sellingPricePaise: number;
  stock: number;
  unit: string;
  category: string | null;
}

export interface PosCustomer {
  id: string;
  name: string;
  phone: string | null;
  outstandingPaise: number;
}

interface CartLine {
  productId: string;
  name: string;
  unit: string;
  unitPricePaise: number;
  quantity: number;
  stock: number;
}

interface PaymentLine {
  id: string;
  method: "cash" | "upi" | "card" | "bank_transfer" | "other";
  amount: string;
}

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "other", label: "Other" },
] as const;

const ZERO_TOTALS: BillTotals = {
  subtotalPaise: 0,
  billDiscountPaise: 0,
  taxablePaise: 0,
  taxPaise: 0,
  totalPaise: 0,
};

function newPaymentLine(method: PaymentLine["method"] = "cash"): PaymentLine {
  return { id: crypto.randomUUID(), method, amount: "" };
}

export function Pos({
  products,
  customers,
  taxPercent,
  taxInclusive,
  businessId,
}: {
  products: PosProduct[];
  customers: PosCustomer[];
  taxPercent: number;
  taxInclusive: boolean;
  businessId: string;
}) {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [billDiscount, setBillDiscount] = useState("");
  const [notes, setNotes] = useState("");
  const [payments, setPayments] = useState<PaymentLine[]>([newPaymentLine()]);
  const [error, setError] = useState<string | null>(null);
  const [completedSale, setCompletedSale] = useState<string | null>(null);
  const [queued, setQueued] = useState<QueuedSale[]>([]);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const clientIdRef = useRef<string>(crypto.randomUUID());

  const refreshQueue = useCallback(async () => {
    setQueued(await listQueuedSales(businessId));
  }, [businessId]);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue]);

  const syncQueue = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    const sales = await listQueuedSales(businessId);
    for (const sale of sales) {
      if (sale.status !== "pending") continue;
      const result = await createSaleAction({
        ...sale.payload,
        expectedTotalPaise: sale.expectedTotalPaise,
      });
      if (result.ok) {
        await removeQueuedSale(sale.id);
      } else if (result.offline) {
        break; // still offline - try again on the next online event
      } else {
        // Conflict (price changed, stock gone, permission): never overwrite.
        await markQueuedSaleConflict(sale.id, result.message);
      }
    }
    await refreshQueue();
  }, [businessId, refreshQueue]);

  useEffect(() => {
    const handleOnline = () => {
      void syncQueue();
    };
    window.addEventListener("online", handleOnline);
    void syncQueue();
    return () => window.removeEventListener("online", handleOnline);
  }, [syncQueue]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products.slice(0, 60);
    return products
      .filter(
        (product) =>
          product.name.toLowerCase().includes(term) ||
          (product.sku ?? "").toLowerCase().includes(term) ||
          (product.barcode ?? "").toLowerCase().includes(term),
      )
      .slice(0, 60);
  }, [products, search]);

  const billDiscountPaise = (() => {
    if (!billDiscount.trim()) return 0;
    return parseRupeesToPaise(billDiscount) ?? 0;
  })();

  const totals = useMemo<BillTotals>(() => {
    if (cart.length === 0) return ZERO_TOTALS;
    try {
      return computeBillTotals({
        lines: cart.map((line) => ({
          unitPricePaise: line.unitPricePaise,
          quantity: line.quantity,
        })),
        taxPercent,
        billDiscountPaise,
        taxInclusive,
      });
    } catch {
      return ZERO_TOTALS;
    }
  }, [cart, taxPercent, billDiscountPaise, taxInclusive]);

  const explicitPaid = payments.reduce((sum, payment) => {
    const paise = parseRupeesToPaise(payment.amount);
    return sum + (paise ?? 0);
  }, 0);

  // A single empty payment means "exact amount".
  const effectivePaid =
    payments.length === 1 && !payments[0]?.amount.trim() ? totals.totalPaise : explicitPaid;

  const due = Math.max(totals.totalPaise - effectivePaid, 0);
  const change = Math.max(effectivePaid - totals.totalPaise, 0);
  const needsCustomer = due > 0;

  function addProduct(product: PosProduct) {
    setError(null);
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        if (existing.quantity + 1 > product.stock) return current;
        return current.map((line) =>
          line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      if (product.stock <= 0) return current;
      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          unit: product.unit,
          unitPricePaise: product.sellingPricePaise,
          quantity: 1,
          stock: product.stock,
        },
      ];
    });
  }

  function setQuantity(productId: string, quantity: number) {
    setCart((current) =>
      current
        .map((line) =>
          line.productId === productId
            ? { ...line, quantity: Math.min(Math.max(quantity, 0), line.stock) }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const term = search.trim().toLowerCase();
    if (!term) return;
    const exact = products.find((product) => (product.barcode ?? "").toLowerCase() === term);
    const target = exact ?? filtered[0];
    if (target) {
      addProduct(target);
      setSearch("");
    }
  }

  function resetBill() {
    setCart([]);
    setCustomerId("");
    setBillDiscount("");
    setNotes("");
    setPayments([newPaymentLine()]);
    setError(null);
    setCompletedSale(null);
    clientIdRef.current = crypto.randomUUID();
  }

  function handleCheckout() {
    setError(null);
    if (cart.length === 0) {
      setError("Add at least one product to the bill.");
      return;
    }
    if (needsCustomer && !customerId) {
      setError("This bill has an unpaid amount - select a customer for the credit balance.");
      return;
    }
    if (payments.some((payment) => payment.amount.trim() && parseRupeesToPaise(payment.amount) === null)) {
      setError("One of the payment amounts is invalid.");
      return;
    }
    if (effectivePaid > totals.totalPaise && change > 0 && payments.length === 1) {
      // Cash tendered above total is fine - change is returned.
    } else if (effectivePaid > totals.totalPaise) {
      setError("Payments exceed the bill total. Reduce the amounts.");
      return;
    }

    const paymentPayload = payments
      .map((payment) => ({
        method: payment.method,
        amountPaise:
          payments.length === 1 && !payment.amount.trim()
            ? totals.totalPaise
            : (parseRupeesToPaise(payment.amount) ?? 0),
        reference: undefined,
      }))
      .filter((payment) => payment.amountPaise > 0);

    const payload: SalePayload = {
      clientId: clientIdRef.current,
      customerId: customerId ? customerId : null,
      billDiscountPaise,
      notes: notes.trim() || undefined,
      items: cart.map((line) => ({
        productId: line.productId,
        quantity: line.quantity,
        discountPaise: 0,
      })),
      payments: paymentPayload,
      expectedTotalPaise: totals.totalPaise,
    };

    const expectedTotal = totals.totalPaise;

    startTransition(async () => {
      const result = await createSaleAction(payload);

      if (result.ok) {
        setCompletedSale(result.saleId);
        setCart([]);
      } else if (result.offline) {
        // Keep the bill on this device; sync later with conflict detection.
        await enqueueSale({
          id: payload.clientId,
          businessId,
          createdAt: Date.now(),
          expectedTotalPaise: expectedTotal,
          payload,
          status: "pending",
        });
        setCart([]);
        setPayments([newPaymentLine()]);
        setBillDiscount("");
        setNotes("");
        setCustomerId("");
        setError(null);
        setOfflineSaved(true);
        clientIdRef.current = crypto.randomUUID();
        await refreshQueue();
      } else {
        setError(result.message);
      }
    });
  }

  if (completedSale) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-success-500/30 bg-success-500/5 p-8 text-center">
        <CheckCircle2 className="mx-auto mb-3 size-10 text-success-400" aria-hidden="true" />
        <h2 className="font-display text-xl font-semibold">Sale completed</h2>
        <p className="mt-1 text-sm text-mist-400">
          The bill was recorded, stock updated and the customer ledger kept in sync.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/sales/${completedSale}`}>
            <Button>
              <ReceiptText className="size-4" aria-hidden="true" />
              View receipt
            </Button>
          </Link>
          <Button variant="secondary" onClick={resetBill}>
            New sale
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      {/* Products */}
      <section aria-labelledby="pos-products" className="rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="pos-products" className="font-display text-sm font-semibold text-mist-100">
            Products
          </h2>
          <p className="text-xs text-mist-500">{products.length} available</p>
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist-500" aria-hidden="true" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search or scan a barcode, press Enter to add..."
            aria-label="Search products"
            className="pl-9"
            autoFocus
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Search />}
            title="No products found"
            description={
              products.length === 0
                ? "Add products in Inventory before billing."
                : "Try another name, SKU or barcode."
            }
          />
        ) : (
          <ul className="grid max-h-[28rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {filtered.map((product) => {
              const inCart = cart.find((line) => line.productId === product.id);
              const maxed = (inCart?.quantity ?? 0) >= product.stock;
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => addProduct(product)}
                    disabled={product.stock <= 0 || maxed}
                    className={cn(
                      "flex w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors",
                      product.stock <= 0 || maxed
                        ? "cursor-not-allowed border-ink-600 opacity-50"
                        : "border-ink-600 hover:border-electric-500/50 hover:bg-ink-800",
                    )}
                  >
                    <span className="line-clamp-1 text-sm font-medium text-mist-100">{product.name}</span>
                    <span className="flex items-center justify-between text-xs">
                      <span className="text-mist-400">
                        {formatINR(product.sellingPricePaise)} / {product.unit}
                      </span>
                      <span className={product.stock <= 0 ? "text-danger-400" : "text-mist-500"}>
                        {product.stock <= 0 ? "Out of stock" : `${product.stock} left`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Cart & checkout */}
      <section aria-labelledby="pos-cart" className="flex flex-col rounded-[var(--radius-card)] border border-ink-600 bg-ink-850/70 p-4 sm:p-5">
        <h2 id="pos-cart" className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-mist-100">
          <ShoppingCart className="size-4 text-mist-500" aria-hidden="true" />
          Current bill
        </h2>

        {offlineSaved ? (
          <Alert tone="warning" className="mb-3" title="Bill kept on this device">
            You were offline, so nothing was lost: the bill syncs automatically when the
            connection returns. It cannot create a duplicate.
            <button type="button" onClick={() => setOfflineSaved(false)} className="ml-2 underline">
              Dismiss
            </button>
          </Alert>
        ) : null}

        {queued.length > 0 ? (
          <div className="mb-3 rounded-xl border border-warning-500/25 bg-warning-500/5 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wider text-warning-400">
                Offline bills ({queued.filter((sale) => sale.status === "pending").length} waiting)
              </p>
              <button type="button" onClick={() => void syncQueue()} className="text-xs text-electric-300 underline">
                Sync now
              </button>
            </div>
            <ul className="space-y-2">
              {queued.map((sale) => (
                <li key={sale.id} className="rounded-lg bg-ink-900/70 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-mist-300">
                      {new Date(sale.createdAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {formatINR(sale.expectedTotalPaise)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span
                        className={
                          sale.status === "pending" ? "text-warning-400" : "font-medium text-danger-400"
                        }
                      >
                        {sale.status === "pending" ? "Waiting to sync" : "Needs review"}
                      </span>
                      <button
                        type="button"
                        className="text-mist-500 underline hover:text-danger-400"
                        onClick={async () => {
                          await removeQueuedSale(sale.id);
                          await refreshQueue();
                        }}
                      >
                        Discard
                      </button>
                    </span>
                  </div>
                  {sale.error ? <p className="mt-1 text-danger-400">{sale.error}</p> : null}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-mist-500">
              Bills that need review are never adjusted silently - check the stock and price,
              then discard or re-bill.
            </p>
          </div>
        ) : null}

        {cart.length === 0 ? (
          <EmptyState
            icon={<ShoppingCart />}
            title="The bill is empty"
            description="Pick products on the left, or scan a barcode."
            className="my-2"
          />
        ) : (
          <ul className="mb-3 max-h-64 space-y-2 overflow-y-auto pr-1">
            {cart.map((line) => (
              <li key={line.productId} className="rounded-xl border border-ink-600 bg-ink-900/60 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-mist-100">{line.name}</p>
                    <p className="text-xs text-mist-500">
                      {formatINR(line.unitPricePaise)} / {line.unit} · max {line.stock}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuantity(line.productId, 0)}
                    className="rounded-md p-1 text-mist-500 hover:bg-danger-500/10 hover:text-danger-400"
                    aria-label={`Remove ${line.name}`}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQuantity(line.productId, line.quantity - 1)}
                      className="flex size-7 items-center justify-center rounded-md border border-ink-500 text-mist-300 hover:bg-ink-700"
                      aria-label={`Decrease ${line.name}`}
                    >
                      <Minus className="size-3" aria-hidden="true" />
                    </button>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={line.stock}
                      step="0.001"
                      value={line.quantity}
                      onChange={(event) => setQuantity(line.productId, Number(event.target.value))}
                      aria-label={`Quantity of ${line.name}`}
                      className="h-7 w-16 rounded-md border border-ink-500 bg-ink-900 px-2 text-center text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity(line.productId, line.quantity + 1)}
                      className="flex size-7 items-center justify-center rounded-md border border-ink-500 text-mist-300 hover:bg-ink-700"
                      aria-label={`Increase ${line.name}`}
                    >
                      <Plus className="size-3" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-sm font-medium text-mist-100">
                    {formatINR(Math.round(line.unitPricePaise * line.quantity))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto space-y-3 border-t border-ink-600 pt-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label htmlFor="pos-customer" className="mb-1 flex items-center gap-1.5 text-xs text-mist-400">
                <UserRound className="size-3" aria-hidden="true" /> Customer {needsCustomer ? "(required for credit)" : "(optional)"}
              </label>
              <Select id="pos-customer" value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
                <option value="">Walk-in</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.phone ? ` · ${customer.phone}` : ""}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="pos-discount" className="mb-1 block text-xs text-mist-400">
                Bill discount (₹)
              </label>
              <Input
                id="pos-discount"
                inputMode="decimal"
                value={billDiscount}
                onChange={(event) => setBillDiscount(event.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-mist-400">Payments</p>
            {payments.map((payment, index) => (
              <div key={payment.id} className="flex items-center gap-2">
                <Select
                  value={payment.method}
                  aria-label={`Payment ${index + 1} method`}
                  className="w-36"
                  onChange={(event) =>
                    setPayments((current) =>
                      current.map((row) =>
                        row.id === payment.id
                          ? { ...row, method: event.target.value as PaymentLine["method"] }
                          : row,
                      ),
                    )
                  }
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </Select>
                <Input
                  inputMode="decimal"
                  value={payment.amount}
                  aria-label={`Payment ${index + 1} amount in rupees`}
                  placeholder={payments.length === 1 ? "Exact amount" : "Amount"}
                  onChange={(event) =>
                    setPayments((current) =>
                      current.map((row) =>
                        row.id === payment.id ? { ...row, amount: event.target.value } : row,
                      ),
                    )
                  }
                />
                {payments.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => setPayments((current) => current.filter((row) => row.id !== payment.id))}
                    className="rounded-md p-1.5 text-mist-500 hover:bg-danger-500/10 hover:text-danger-400"
                    aria-label={`Remove payment ${index + 1}`}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))}
            {payments.length < 5 ? (
              <button
                type="button"
                onClick={() => setPayments((current) => [...current, newPaymentLine()])}
                className="text-xs text-electric-300 hover:underline"
              >
                + Add split payment
              </button>
            ) : null}
          </div>

          <div>
            <label htmlFor="pos-notes" className="mb-1 block text-xs text-mist-400">
              Notes (optional)
            </label>
            <Textarea
              id="pos-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              maxLength={500}
              placeholder="Anything to remember about this bill"
            />
          </div>

          <dl className="space-y-1 rounded-xl bg-ink-900/70 p-3 text-sm">
            <div className="flex justify-between text-mist-400">
              <dt>Subtotal</dt>
              <dd>{formatINR(totals.subtotalPaise)}</dd>
            </div>
            {totals.billDiscountPaise > 0 ? (
              <div className="flex justify-between text-mist-400">
                <dt>Discount</dt>
                <dd>-{formatINR(totals.billDiscountPaise)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between text-mist-400">
              <dt>Tax ({taxPercent}%{taxInclusive ? ", included" : ""})</dt>
              <dd>{formatINR(totals.taxPaise)}</dd>
            </div>
            <div className="flex justify-between border-t border-ink-600 pt-1.5 font-display text-base font-semibold text-mist-100">
              <dt>Total</dt>
              <dd>{formatINR(totals.totalPaise)}</dd>
            </div>
            {due > 0 ? (
              <div className="flex justify-between text-warning-400">
                <dt>Due (credit)</dt>
                <dd>{formatINR(due)}</dd>
              </div>
            ) : null}
            {change > 0 && payments.length === 1 ? (
              <div className="flex justify-between text-success-400">
                <dt>Change to return</dt>
                <dd>{formatINR(change)}</dd>
              </div>
            ) : null}
          </dl>

          {error ? <Alert tone="danger">{error}</Alert> : null}

          <Button
            className="w-full"
            size="lg"
            disabled={pending || cart.length === 0}
            onClick={handleCheckout}
          >
            {pending ? "Recording sale..." : `Complete sale · ${formatINR(totals.totalPaise)}`}
          </Button>
          <p className="text-center text-[11px] text-mist-500">
            Totals are recalculated and validated on the server before the bill is saved.
          </p>
        </div>
      </section>
    </div>
  );
}
