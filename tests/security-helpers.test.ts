import { describe, expect, it } from "vitest";
import { rateLimit } from "../lib/rate-limit";
import { sanitizeSearchTerm } from "../lib/utils";

describe("rateLimit", () => {
  it("allows up to the limit then blocks", () => {
    const key = `test-${Math.random()}`;
    const options = { limit: 3, windowMs: 60_000 };
    expect(rateLimit(key, options).ok).toBe(true);
    expect(rateLimit(key, options).ok).toBe(true);
    expect(rateLimit(key, options).ok).toBe(true);
    const blocked = rateLimit(key, options);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("keeps separate buckets per key", () => {
    const a = `a-${Math.random()}`;
    const b = `b-${Math.random()}`;
    rateLimit(a, { limit: 1, windowMs: 60_000 });
    expect(rateLimit(a, { limit: 1, windowMs: 60_000 }).ok).toBe(false);
    expect(rateLimit(b, { limit: 1, windowMs: 60_000 }).ok).toBe(true);
  });
});

describe("sanitizeSearchTerm", () => {
  it("removes PostgREST filter syntax characters", () => {
    expect(sanitizeSearchTerm("rice, (500g).ilike.%")).toBe("rice 500g ilike");
    expect(sanitizeSearchTerm("  basmati   rice  ")).toBe("basmati rice");
  });

  it("limits the length", () => {
    expect(sanitizeSearchTerm("x".repeat(500)).length).toBe(80);
  });
});
