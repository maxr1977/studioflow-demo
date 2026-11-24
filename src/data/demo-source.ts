import { readClock, systemClock, type DemoClock } from '../domain/clock';
import { DemoError } from '../domain/DemoError';
import { dashboardSummary } from '../domain/selectors';
import type { Customer, DemoDataSource, Order } from '../domain/types';
import {
  validateCustomerInput,
  validateOrderInput,
} from '../domain/validation';
import { createDemoSnapshot } from './fixtures';

export interface DemoSourceOptions {
  clock?: DemoClock;
}

// Capture primitive input fields before the async boundary. Invalid object-valued
// fields are rejected by validation; extra metadata never reaches the snapshot.
function captureInput(value: unknown): unknown {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? { ...value }
    : value;
}

export function createDemoSource({
  clock = systemClock,
}: DemoSourceOptions = {}): DemoDataSource {
  let sessionStartedAt = readClock(clock);
  let snapshot = createDemoSnapshot(sessionStartedAt);
  let sequence = 0;
  let generation = 0;
  let disposed = false;

  function assertActive(expected: number, signal?: AbortSignal) {
    if (disposed) throw new DemoError('DISPOSED');
    if (expected !== generation) throw new DemoError('STALE_SESSION');
    if (signal?.aborted) throw new DemoError('CANCELLED');
  }

  async function run<T>(operation: () => T, signal?: AbortSignal): Promise<T> {
    const expected = generation;
    assertActive(expected, signal);
    // Reset/dispose/abort between request and commit invalidates this operation.
    await Promise.resolve();
    assertActive(expected, signal);
    return structuredClone(operation());
  }

  function timestamp(write = false): string {
    const milliseconds = Math.max(
      Date.parse(readClock(clock)),
      Date.parse(snapshot.asOf) + (write ? 1 : 0),
    );
    return new Date(milliseconds).toISOString();
  }

  function customer(id: string): Customer {
    const found = snapshot.customers.find((item) => item.id === id);
    if (!found) throw new DemoError('CUSTOMER_NOT_FOUND');
    return found;
  }

  function order(id: string): Order {
    const found = snapshot.orders.find((item) => item.id === id);
    if (!found) throw new DemoError('ORDER_NOT_FOUND');
    return found;
  }

  return {
    mode: 'memory',
    get generation() {
      return generation;
    },
    get sessionStartedAt() {
      return sessionStartedAt;
    },
    load(selection, signal) {
      const detail = selection ? { ...selection } : undefined;
      return run(() => {
        if (detail?.kind === 'customers') customer(detail.id);
        else if (detail?.kind === 'orders') order(detail.id);
        else if (detail) throw new DemoError('INVALID_SELECTION');
        snapshot.asOf = timestamp();
        return { ...snapshot, summary: dashboardSummary(snapshot) };
      }, signal);
    },
    getCustomer(id) {
      return run(() => customer(id));
    },
    getOrder(id) {
      return run(() => order(id));
    },
    saveCustomer(value, id) {
      const input = captureInput(value);
      return run(() => {
        const existing = id === undefined ? undefined : customer(id);
        const result = validateCustomerInput(input);
        if (!result.value)
          throw new DemoError('VALIDATION_ERROR', result.errors);
        const now = timestamp(true);
        const saved: Customer = {
          ...result.value,
          id: existing?.id ?? `session-${generation}-customer-${++sequence}`,
          revision: existing ? (existing.revision ?? 0) + 1 : 0,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
        snapshot = {
          ...snapshot,
          asOf: now,
          customers: [
            ...snapshot.customers.filter((item) => item.id !== id),
            saved,
          ],
        };
        return saved;
      });
    },
    saveOrder(value, id) {
      const input = captureInput(value);
      return run(() => {
        const existing = id === undefined ? undefined : order(id);
        const result = validateOrderInput(
          input,
          snapshot.customers,
          existing?.status,
        );
        if (!result.value)
          throw new DemoError('VALIDATION_ERROR', result.errors);
        const now = timestamp(true);
        const saved: Order = {
          ...result.value,
          id: existing?.id ?? `session-${generation}-order-${++sequence}`,
          revision: existing ? (existing.revision ?? 0) + 1 : 0,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
        snapshot = {
          ...snapshot,
          asOf: now,
          orders: [...snapshot.orders.filter((item) => item.id !== id), saved],
        };
        return saved;
      });
    },
    deleteOrder(id) {
      return run(() => {
        order(id);
        const now = timestamp(true);
        snapshot = {
          ...snapshot,
          asOf: now,
          orders: snapshot.orders.filter((item) => item.id !== id),
        };
      });
    },
    deleteCustomer(id) {
      return run(() => {
        customer(id);
        if (snapshot.orders.some((item) => item.customerId === id))
          throw new DemoError('CUSTOMER_HAS_ORDERS');
        const now = timestamp(true);
        snapshot = {
          ...snapshot,
          asOf: now,
          customers: snapshot.customers.filter((item) => item.id !== id),
        };
      });
    },
    reset() {
      assertActive(generation);
      const start = readClock(clock);
      const fresh = createDemoSnapshot(start);
      generation++;
      sequence = 0;
      sessionStartedAt = start;
      snapshot = fresh;
    },
    dispose() {
      disposed = true;
      generation++;
    },
  };
}
