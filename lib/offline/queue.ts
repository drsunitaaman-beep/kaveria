"use client";

/**
 * Offline bill queue stored in IndexedDB.
 *
 * Bills are saved with their idempotency key (client id) and the total the
 * cashier showed the customer. On sync, create_sale() rejects the bill if the
 * total changed (price edit in the meantime) - it is never silently re-priced.
 */

import type { SalePayload } from "@/app/(app)/billing/actions";

export interface QueuedSale {
  /** Same id as the sale's idempotency key - retries can never duplicate. */
  id: string;
  businessId: string;
  createdAt: number;
  expectedTotalPaise: number;
  payload: SalePayload;
  status: "pending" | "conflict";
  error?: string;
}

const DB_NAME = "kaveria-offline";
const DB_VERSION = 1;
const STORE = "queued-sales";

function indexedDbAvailable(): boolean {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!indexedDbAvailable()) {
      reject(new Error("IndexedDB is not available in this browser"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB error"));
  });
}

function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = run(transaction.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
        transaction.oncomplete = () => db.close();
      }),
  );
}

export async function enqueueSale(sale: QueuedSale): Promise<void> {
  await withStore("readwrite", (store) => store.put(sale));
}

export async function listQueuedSales(businessId: string): Promise<QueuedSale[]> {
  try {
    const all = await withStore<QueuedSale[]>("readonly", (store) => store.getAll() as IDBRequest<QueuedSale[]>);
    return all
      .filter((sale) => sale.businessId === businessId)
      .sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return [];
  }
}

export async function removeQueuedSale(id: string): Promise<void> {
  await withStore("readwrite", (store) => store.delete(id));
}

export async function markQueuedSaleConflict(id: string, error: string): Promise<void> {
  const existing = await withStore<QueuedSale | undefined>(
    "readonly",
    (store) => store.get(id) as IDBRequest<QueuedSale | undefined>,
  );
  if (!existing) return;
  await withStore("readwrite", (store) => store.put({ ...existing, status: "conflict", error }));
}

export async function clearQueuedSales(): Promise<void> {
  try {
    await withStore("readwrite", (store) => store.clear());
  } catch {
    // Nothing to clear or IndexedDB unavailable.
  }
}
