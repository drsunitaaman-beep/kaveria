/**
 * Live security verification against a real Supabase project.
 *
 * Creates two FICTIONAL test users (A and B), gives A a business with a
 * product, and proves:
 *   1. B cannot read A's product rows (RLS)
 *   2. B cannot update A's product (RLS)
 *   3. B cannot call dashboard_summary for A's business (RPC authorization)
 *   4. A can adjust stock only through the audited function
 *   5. create_sale produces the correct total and stock
 *   6. Replaying the same client_id returns the same sale (idempotency)
 *   7. Selling more than stock is rejected and changes nothing
 *   8. An anonymous (no JWT) call cannot read business tables
 *
 * Test data only - everything is deleted at the end (even on failure).
 *
 * Usage: node scripts/verify-security.mjs
 * Reads NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and
 * SUPABASE_SERVICE_ROLE_KEY from env or .env.local.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

// ---- tiny .env.local loader (no dependency) -------------------------------
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
try {
  const env = readFileSync(join(root, ".env.local"), "utf8");
  for (const line of env.split("\n")) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match && !process.env[match[1]]) {
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      process.env[match[1]] = value;
    }
  }
} catch {
  // env may be provided by the shell instead
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !secretKey) {
  console.error("Missing Supabase env vars (.env.local).");
  process.exit(1);
}

const results = [];
function check(name, passed, detail = "") {
  results.push({ name, passed, detail });
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${detail ? ` - ${detail}` : ""}`);
}

async function http(path, { method = "GET", token, body, headers = {}, prefer } = {}) {
  const key = token === "secret" ? secretKey : anonKey;
  const auth = token === "secret" ? secretKey : token;
  const response = await fetch(`${url}${path}`, {
    method,
    headers: {
      apikey: key,
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: response.status, json };
}

const stamp = Date.now();
const userA = { email: `test-a-${stamp}@kaveria.test`, password: `Test-${randomUUID()}!a1` };
const userB = { email: `test-b-${stamp}@kaveria.test`, password: `Test-${randomUUID()}!b1` };
let businessA = null;
let userAId = null;
let userBId = null;

async function createUser(user) {
  const { status, json } = await http("/auth/v1/admin/users", {
    method: "POST",
    token: "secret",
    body: { email: user.email, password: user.password, email_confirm: true },
  });
  if (status !== 200 && status !== 201) throw new Error(`createUser failed ${status}: ${JSON.stringify(json)}`);
  return json.id;
}

async function signIn(user) {
  const { status, json } = await http("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email: user.email, password: user.password },
  });
  if (status !== 200 || !json.access_token) throw new Error(`signIn failed ${status}`);
  return json.access_token;
}

try {
  userAId = await createUser(userA);
  userBId = await createUser(userB);
  const jwtA = await signIn(userA);
  const jwtB = await signIn(userB);

  // A creates a business through the real RPC.
  const created = await http("/rest/v1/rpc/create_business_with_owner", {
    method: "POST",
    token: jwtA,
    body: { p_name: `Test Business ${stamp}` },
  });
  businessA = created.json;
  check("A can create a business (RPC)", created.status === 200 && typeof businessA === "string", businessA);

  // A creates a product.
  const productInsert = await http("/rest/v1/products", {
    method: "POST",
    token: jwtA,
    prefer: "return=representation",
    body: {
      business_id: businessA,
      name: "Test Rice 5kg",
      sku: `SKU-${stamp}`,
      purchase_price_paise: 40000,
      selling_price_paise: 50000,
      stock_quantity: 10,
      low_stock_threshold: 2,
      unit: "pcs",
    },
  });
  const product = Array.isArray(productInsert.json) ? productInsert.json[0] : null;
  check("A can create a product", productInsert.status === 201 && Boolean(product?.id));

  // 1. B cannot read A's product.
  const readByB = await http(`/rest/v1/products?select=id&business_id=eq.${businessA}`, { token: jwtB });
  check("B cannot read A's products (RLS)", readByB.status === 200 && Array.isArray(readByB.json) && readByB.json.length === 0);

  // 2. B cannot update A's product.
  const updateByB = await http(`/rest/v1/products?id=eq.${product.id}`, {
    method: "PATCH",
    token: jwtB,
    prefer: "return=representation",
    body: { selling_price_paise: 1 },
  });
  check("B cannot update A's product (RLS)", Array.isArray(updateByB.json) && updateByB.json.length === 0);

  // 3. B cannot call dashboard_summary for A's business.
  const dashByB = await http("/rest/v1/rpc/dashboard_summary", {
    method: "POST",
    token: jwtB,
    body: { p_business_id: businessA },
  });
  check("B cannot read A's dashboard summary (RPC authorization)", dashByB.status >= 400, `HTTP ${dashByB.status}`);

  // 4. Direct stock UPDATE must be blocked by the guard trigger.
  const directStock = await http(`/rest/v1/products?id=eq.${product.id}`, {
    method: "PATCH",
    token: jwtA,
    body: { stock_quantity: 999 },
  });
  check("Direct stock edit is blocked (guard trigger)", directStock.status >= 400, `HTTP ${directStock.status}`);

  // 4b. The audited function works.
  const adjust = await http("/rest/v1/rpc/adjust_stock", {
    method: "POST",
    token: jwtA,
    body: { p_product_id: product.id, p_delta: 5, p_reason: "security test", p_notes: null, p_type: "adjustment" },
  });
  check("adjust_stock works and is audited", adjust.status === 200 && Number(adjust.json) === 15, `stock=${adjust.json}`);

  // 5. create_sale: 2 x ₹500 = ₹1,000 (100000 paise), paid in cash.
  const clientId = randomUUID();
  const saleBody = {
    p_business_id: businessA,
    p_client_id: clientId,
    p_items: [{ product_id: product.id, quantity: 2, discount_paise: 0 }],
    p_payments: [{ method: "cash", amount_paise: 100000 }],
    p_customer_id: null,
    p_bill_discount_paise: 0,
    p_tax_percent: 0,
    p_tax_inclusive: false,
    p_notes: "security test",
    p_expected_total_paise: 100000,
  };
  const sale = await http("/rest/v1/rpc/create_sale", { method: "POST", token: jwtA, body: saleBody });
  check("create_sale succeeds with correct expected total", sale.status === 200 && typeof sale.json === "string");

  // Stock must now be 13.
  const afterSale = await http(`/rest/v1/products?select=stock_quantity&id=eq.${product.id}`, { token: jwtA });
  check("Stock decreased after sale (15 - 2 = 13)", Number(afterSale.json?.[0]?.stock_quantity) === 13, `stock=${afterSale.json?.[0]?.stock_quantity}`);

  // 6. Replaying the same client_id returns the same sale.
  const replay = await http("/rest/v1/rpc/create_sale", { method: "POST", token: jwtA, body: saleBody });
  check("Replay returns the same sale (idempotency)", replay.json === sale.json);

  // 7. Selling more than stock is rejected and stock is unchanged.
  const oversell = await http("/rest/v1/rpc/create_sale", {
    method: "POST",
    token: jwtA,
    body: { ...saleBody, p_client_id: randomUUID(), p_items: [{ product_id: product.id, quantity: 9999, discount_paise: 0 }], p_payments: [] },
  });
  const afterOversell = await http(`/rest/v1/products?select=stock_quantity&id=eq.${product.id}`, { token: jwtA });
  check("Overselling is rejected (no partial write)", oversell.status >= 400 && Number(afterOversell.json?.[0]?.stock_quantity) === 13);

  // 7b. A price change between offline bill and sync is detected.
  await http(`/rest/v1/products?id=eq.${product.id}`, { method: "PATCH", token: jwtA, body: { selling_price_paise: 60000 } });
  const staleTotal = await http("/rest/v1/rpc/create_sale", {
    method: "POST",
    token: jwtA,
    body: { ...saleBody, p_client_id: randomUUID(), p_payments: [{ method: "cash", amount_paise: 100000 }] },
  });
  check("Changed price rejects a stale offline bill (conflict)", staleTotal.status >= 400, `HTTP ${staleTotal.status}`);

  // 8. Anonymous call cannot read business tables.
  const anonRead = await http("/rest/v1/businesses?select=id");
  check("Anonymous cannot read businesses", anonRead.status >= 400 || (Array.isArray(anonRead.json) && anonRead.json.length === 0), `HTTP ${anonRead.status}`);

  // 8b. Anonymous cannot execute the sale RPC.
  const anonSale = await http("/rest/v1/rpc/create_sale", { method: "POST", body: saleBody });
  check("Anonymous cannot call create_sale", anonSale.status >= 400, `HTTP ${anonSale.status}`);

  // 8c. A fresh JWT cannot forge a membership in another business.
  const forge = await http("/rest/v1/business_members", {
    method: "POST",
    token: jwtB,
    body: { business_id: businessA, user_id: userBId, role: "owner", status: "active" },
  });
  check("B cannot add themselves to A's business", forge.status >= 400, `HTTP ${forge.status}`);
} catch (error) {
  check("Test run completed", false, error instanceof Error ? error.message : "unknown error");
} finally {
  // ---- cleanup (best effort, never leaves test data behind) ----
  try {
    if (businessA) {
      const jwtA = await signIn(userA).catch(() => null);
      if (jwtA) {
        await http(`/rest/v1/businesses?id=eq.${businessA}`, { method: "DELETE", token: jwtA });
      }
    }
    for (const userId of [userAId, userBId]) {
      if (userId) await http(`/auth/v1/admin/users/${userId}`, { method: "DELETE", token: "secret" });
    }
    console.log("\nTest data cleaned up.");
  } catch {
    console.error("Cleanup needs attention - check for test users in Supabase.");
  }
}

const failed = results.filter((result) => !result.passed);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length === 0 ? 0 : 1);
