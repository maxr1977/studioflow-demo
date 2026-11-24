import { describe, expect, it } from 'vitest';
import { createDemoSnapshot } from '../data/fixtures';
import {
  allowedStatuses,
  deadlineState,
  filterOrders,
  parseOrderQuery,
  summarize,
} from './selectors';
import {
  validateCustomer,
  validateOrder,
  type OrderFields,
} from './validation';
const testAsOf = '2035-07-15T10:00:00.000Z';
const base: OrderFields = {
  title: 'Demo-Auftrag',
  customerId: 'customer-a',
  service: 'portrait',
  status: 'new',
  price: '',
  dueDate: '',
  description: '',
};
describe('Deterministic demo data and calculations', () => {
  it('provides isolated fictional records with valid references and integer cents', () => {
    const first = createDemoSnapshot(testAsOf),
      second = createDemoSnapshot(testAsOf);
    expect(first).toEqual(second);
    expect(
      first.customers.every(
        (customer) =>
          customer.displayName.startsWith('Demo-') &&
          customer.email?.endsWith('.invalid'),
      ),
    ).toBe(true);
    expect(
      first.orders.every(
        (order) =>
          first.customers.some(
            (customer) => customer.id === order.customerId,
          ) &&
          (order.priceCents === null || Number.isSafeInteger(order.priceCents)),
      ),
    ).toBe(true);
    if (first.orders[0]) first.orders[0].title = 'Changed in test';
    expect(createDemoSnapshot(testAsOf)).toEqual(second);
  });
  it('derives all status and deadline totals from the same records', () => {
    const summary = summarize(createDemoSnapshot(testAsOf));
    expect(summary.total).toBe(12);
    expect(summary.counts).toEqual({
      new: 3,
      in_progress: 4,
      review: 2,
      completed: 3,
    });
    expect(summary.dueSoon).toHaveLength(5);
    expect(summary.overdue).toHaveLength(2);
    expect(
      summary.dueSoon.some((order) => summary.overdue.includes(order)),
    ).toBe(false);
    expect(
      summarize({
        asOf: createDemoSnapshot(testAsOf).asOf,
        customers: [],
        orders: [],
      }).total,
    ).toBe(0);
  });
  it('excludes completed orders and handles exact time boundaries', () => {
    const snapshot = createDemoSnapshot(testAsOf),
      order = snapshot.orders[0];
    if (!order) throw new Error('Fixture missing');
    expect(
      deadlineState({ ...order, dueAt: snapshot.asOf }, snapshot.asOf),
    ).toBe('soon');
    expect(
      deadlineState(
        {
          ...order,
          dueAt: new Date(Date.parse(snapshot.asOf) - 1).toISOString(),
        },
        snapshot.asOf,
      ),
    ).toBe('overdue');
    expect(
      deadlineState(
        { ...order, status: 'completed', dueAt: '2000-01-01T00:00:00.000Z' },
        snapshot.asOf,
      ),
    ).toBe('all');
    expect(deadlineState({ ...order, dueAt: null }, snapshot.asOf)).toBe('all');
    expect(
      deadlineState(
        {
          ...order,
          dueAt: new Date(
            Date.parse(snapshot.asOf) + 7 * 86400000,
          ).toISOString(),
        },
        snapshot.asOf,
      ),
    ).toBe('soon');
  });
  it('combines customer-name search, status and deadline filters', () => {
    const snapshot = createDemoSnapshot(testAsOf);
    const query = parseOrderQuery(
      new URLSearchParams(
        'q=demo-kunde%20e&status=in_progress&deadline=overdue',
      ),
    );
    expect(filterOrders(snapshot, query).map((order) => order.id)).toEqual([
      'order-011',
    ]);
    expect(filterOrders(snapshot, { ...query, q: '[' })).toEqual([]);
  });
  it('sorts null deadlines last and prices as cents', () => {
    const snapshot = createDemoSnapshot(testAsOf),
      query = parseOrderQuery(new URLSearchParams());
    const due = filterOrders(snapshot, query);
    expect(due[0]?.id).toBe('order-009');
    expect(due.at(-1)?.dueAt).toBeNull();
    const prices = filterOrders(snapshot, { ...query, sort: 'priceDesc' });
    expect(prices[0]?.priceCents).toBe(49900);
    expect(prices.at(-1)?.priceCents).toBeNull();
  });
  it('normalizes unknown URL filter values', () => {
    expect(
      parseOrderQuery(
        new URLSearchParams('status=unknown&sort=bad&deadline=bad'),
      ),
    ).toEqual({ q: '', status: 'all', sort: 'dueAsc', deadline: 'all' });
  });
});
describe('Local form validation', () => {
  it.each([
    ['0', 0],
    ['0,29', 29],
    ['149.9', 14990],
    ['999999,99', 99999999],
  ])('parses %s without rounding stored cents', (price, cents) => {
    expect(
      validateOrder({ ...base, price }, createDemoSnapshot(testAsOf).customers)
        .value?.priceCents,
    ).toBe(cents);
  });
  it.each(['-1', '1,999', '1e3', '1000000', '1.000,00'])(
    'rejects invalid amount %s',
    (price) => {
      expect(
        validateOrder(
          { ...base, price },
          createDemoSnapshot(testAsOf).customers,
        ).errors['price'],
      ).toBeTruthy();
    },
  );
  it('distinguishes an unspecified price from a free order', () => {
    expect(
      validateOrder(base, createDemoSnapshot(testAsOf).customers).value
        ?.priceCents,
    ).toBeNull();
    expect(
      validateOrder(
        { ...base, price: '0' },
        createDemoSnapshot(testAsOf).customers,
      ).value?.priceCents,
    ).toBe(0);
  });
  it('rejects missing titles, customers, services and invalid dates', () => {
    const result = validateOrder(
      {
        ...base,
        title: ' ',
        customerId: 'unknown',
        service: '',
        dueDate: '2026-02-30',
      },
      createDemoSnapshot(testAsOf).customers,
    );
    expect(Object.keys(result.errors)).toEqual(
      expect.arrayContaining(['title', 'customerId', 'service', 'dueDate']),
    );
    expect(result.value).toBeUndefined();
  });
  it('permits adjacent corrections and prevents status jumps', () => {
    expect(allowedStatuses('review')).toEqual([
      'in_progress',
      'review',
      'completed',
    ]);
    expect(
      validateOrder(
        { ...base, status: 'completed' },
        createDemoSnapshot(testAsOf).customers,
        'new',
      ).value,
    ).toBeUndefined();
    expect(
      validateOrder(
        { ...base, status: 'in_progress' },
        createDemoSnapshot(testAsOf).customers,
        'new',
      ).value?.status,
    ).toBe('in_progress');
    expect(
      validateOrder(
        { ...base, status: 'review' },
        createDemoSnapshot(testAsOf).customers,
      ).value,
    ).toBeUndefined();
  });
  it('validates fictional contacts and limits notes', () => {
    expect(
      validateCustomer({
        displayName: ' Demo-Kunde G ',
        email: 'kunde-g@example.invalid',
        notes: '',
      }).value?.displayName,
    ).toBe('Demo-Kunde G');
    expect(
      validateCustomer({
        displayName: 'A',
        email: 'keine-adresse',
        notes: 'x'.repeat(1001),
      }).errors,
    ).toHaveProperty('email');
    expect(
      validateCustomer({ displayName: 'A', email: '', notes: 'x'.repeat(1001) })
        .errors,
    ).toHaveProperty('notes');
  });
});
