/**
 * Money handling for KAVERIA.
 *
 * Rule: all monetary amounts are stored and calculated as integer PAISE
 * (1 rupee = 100 paise). Floating point rupees are never stored, because
 * 0.1 + 0.2 !== 0.3 in floating point and a business cannot afford a bill
 * that is off by a paisa.
 *
 * These functions are pure and unit-tested (tests/money.test.ts).
 */

export type Paise = number;

const MAX_AMOUNT_PAISE = 10_000_000_000; // ₹10 crore safety cap

function assertPaise(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer amount in paise`);
  }
  if (value > MAX_AMOUNT_PAISE) {
    throw new RangeError(`${name} exceeds the maximum supported amount`);
  }
}

/** Rounds half away from zero - the convention used on Indian invoices. */
export function roundHalfAwayFromZero(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError("Cannot round a non-finite number");
  return Math.sign(value) * Math.round(Math.abs(value));
}

/** Parses a user-entered rupee string ("₹1,234.50") into integer paise. */
export function parseRupeesToPaise(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [rupees = "0", fraction = ""] = cleaned.split(".");
  const paise = fraction.padEnd(2, "0");
  const value = Number(rupees) * 100 + Number(paise);
  if (!Number.isSafeInteger(value) || value > MAX_AMOUNT_PAISE) return null;
  return value;
}

/** Formats integer paise as Indian rupees, e.g. 123450 -> "₹1,234.50". */
export function formatINR(paise: number, opts: { compact?: boolean } = {}): string {
  if (!Number.isFinite(paise)) return "₹0.00";
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: opts.compact ? 0 : 2,
    maximumFractionDigits: opts.compact ? 0 : 2,
    notation: opts.compact ? "compact" : "standard",
  }).format(rupees);
}

/** Integer paise -> plain rupee string for form inputs: 12050 -> "120.50". */
export function paiseToRupeeString(paise: number): string {
  return (paise / 100).toFixed(2);
}

export interface LineInput {
  unitPricePaise: Paise;
  /** Quantity with up to three decimals (e.g. 1.5 kg). */
  quantity: number;
  discountPaise?: Paise;
}

/**
 * Line total = unit price × quantity − line discount.
 * Rounded once, at the end, to the nearest paisa.
 */
export function computeLineTotalPaise(line: LineInput): Paise {
  const { unitPricePaise, quantity, discountPaise = 0 } = line;
  assertPaise(unitPricePaise, "unitPricePaise");
  assertPaise(discountPaise, "discountPaise");
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new RangeError("quantity must be a positive number");
  }
  const gross = roundHalfAwayFromZero(unitPricePaise * quantity);
  const total = gross - discountPaise;
  if (total < 0) throw new RangeError("line discount cannot exceed the line total");
  return total;
}

export interface BillTotals {
  subtotalPaise: Paise;
  billDiscountPaise: Paise;
  taxablePaise: Paise;
  taxPaise: Paise;
  totalPaise: Paise;
}

/**
 * Server-side bill calculation. Never trust totals sent by the browser -
 * the server recalculates them from stored prices and this function.
 */
export function computeBillTotals(input: {
  lines: LineInput[];
  /** GST percentage, e.g. 18 for 18%. */
  taxPercent?: number;
  billDiscountPaise?: Paise;
  /** When true, item prices already include tax and tax is extracted. */
  taxInclusive?: boolean;
}): BillTotals {
  const {
    lines,
    taxPercent = 0,
    billDiscountPaise = 0,
    taxInclusive = false,
  } = input;

  if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
    throw new RangeError("taxPercent must be between 0 and 100");
  }
  assertPaise(billDiscountPaise, "billDiscountPaise");
  if (lines.length === 0) throw new RangeError("a bill needs at least one line");

  const subtotalPaise = lines.reduce((sum, line) => sum + computeLineTotalPaise(line), 0);
  if (billDiscountPaise > subtotalPaise) {
    throw new RangeError("bill discount cannot exceed the subtotal");
  }
  const discounted = subtotalPaise - billDiscountPaise;

  if (taxInclusive) {
    // Prices already include tax: extract the tax portion.
    const taxPaise = roundHalfAwayFromZero(
      discounted - discounted / (1 + taxPercent / 100),
    );
    return {
      subtotalPaise,
      billDiscountPaise,
      taxablePaise: discounted - taxPaise,
      taxPaise,
      totalPaise: discounted,
    };
  }

  const taxPaise = roundHalfAwayFromZero((discounted * taxPercent) / 100);
  return {
    subtotalPaise,
    billDiscountPaise,
    taxablePaise: discounted,
    taxPaise,
    totalPaise: discounted + taxPaise,
  };
}

/** Sum of payments must equal the bill total for a paid bill. */
export function computeChangePaise(totalPaise: Paise, paidPaise: Paise): Paise {
  assertPaise(totalPaise, "totalPaise");
  assertPaise(paidPaise, "paidPaise");
  if (paidPaise < totalPaise) throw new RangeError("payment is less than the bill total");
  return paidPaise - totalPaise;
}
