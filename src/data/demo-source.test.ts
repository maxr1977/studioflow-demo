import { afterEach, describe, expect, it, vi } from 'vitest';
import { DemoError } from '../domain/DemoError';
import { deadlineFromDate } from '../domain/format';
import {
  dashboardSummary,
  filterCustomers,
  filterOrders,
  parseCustomerQuery,
  parseOrderQuery,
  summarize,
} from '../domain/selectors';
import {
  statuses,
  type CustomerInput,
  type DemoDataSource,
  type OrderInput,
  type StudioSnapshot,
} from '../domain/types';
import { createDemoSource } from './demo-source';

const anchor = '2035-07-15T10:00:00.000Z';
const clock = () => new Date(anchor);
const newCustomer = (): CustomerInput => ({
  displayName: ' Demo-Kunde G ',
  email: 'kunde.g+demo@example.com',
  phone: null,
  notes: ' Fiktiv ',
});
const newOrder = (): OrderInput => ({
  title: ' Neuer Demo-Auftrag ',
  customerId: 'customer-a',
  service: 'portrait',
  status: 'new',
  description: null,
  priceCents: null,
  currency: 'EUR',
  dueAt: deadlineFromDate('2035-07-17'),
});
const source = () => createDemoSource({ clock });

afterEach(() => vi.unstubAllGlobals());

function expectConsistent(snapshot: StudioSnapshot) {
  expect(snapshot.summary).toEqual(dashboardSummary(snapshot));
  expect(snapshot.summary?.totalOrders).toBe(snapshot.orders.length);
  expect(
    Object.values(snapshot.summary?.countsByStatus ?? {}).reduce(
      (sum, value) => sum + value,
      0,
    ),
  ).toBe(snapshot.orders.length);
  for (const order of snapshot.orders) {
    expect(
      snapshot.customers.some((customer) => customer.id === order.customerId),
    ).toBe(true);
    expect(
      order.createdAt <= order.updatedAt && order.updatedAt <= snapshot.asOf,
    ).toBe(true);
  }
}

async function expectValidation(pending: Promise<unknown>, field: string) {
  try {
    await pending;
    throw new Error('Expected a validation failure');
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(DemoError);
    if (!(error instanceof DemoError)) throw error;
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(typeof error.fields[field]).toBe('string');
  }
}

describe('Customer CRUD', () => {
  it('lists, creates, reads, edits and deletes a customer with no orders', async () => {
    const data = source();
    expect((await data.load()).customers).toHaveLength(6);
    const created = await data.saveCustomer(newCustomer());
    expect(created).toMatchObject({
      displayName: 'Demo-Kunde G',
      notes: 'Fiktiv',
      email: 'kunde.g+demo@example.com',
      revision: 0,
    });
    expect(await data.getCustomer(created.id)).toEqual(created);
    expect(
      (await data.load({ kind: 'customers', id: created.id })).customers,
    ).toHaveLength(7);
    const edited = await data.saveCustomer(
      { ...newCustomer(), displayName: 'Demo-Kunde H', phone: ' 030 000000 ' },
      created.id,
    );
    expect(edited).toMatchObject({
      id: created.id,
      revision: 1,
      createdAt: created.createdAt,
      phone: '030 000000',
    });
    expect(edited.updatedAt > created.updatedAt).toBe(true);
    await data.deleteCustomer(created.id);
    await expect(data.getCustomer(created.id)).rejects.toMatchObject({
      code: 'CUSTOMER_NOT_FOUND',
    });
    expectConsistent(await data.load());
  });

  it.each([
    'kunde@example.com',
    'demo@example.invalid',
    'kunde+studio@test.example.org',
    'demo@sub.example.de',
  ])('accepts syntactically valid email %s', async (email) => {
    await expect(
      source().saveCustomer({ ...newCustomer(), email }),
    ).resolves.toMatchObject({ email });
  });

  it.each([
    'ohne-at',
    'a@@example.com',
    'a b@example.com',
    '.a@example.com',
    'a..b@example.com',
    'a@example..com',
    'a@-example.com',
    'a@example.com.',
    'a@localhost',
  ])('rejects malformed email %s', async (email) => {
    await expectValidation(
      source().saveCustomer({ ...newCustomer(), email }),
      'email',
    );
  });

  it('protects customers even when all related orders are completed', async () => {
    const data = source();
    const before = await data.load();
    await expect(data.deleteCustomer('customer-a')).rejects.toMatchObject({
      code: 'CUSTOMER_HAS_ORDERS',
    });
    await data.deleteOrder('order-001');
    await expect(data.deleteCustomer('customer-a')).rejects.toMatchObject({
      code: 'CUSTOMER_HAS_ORDERS',
    });
    await data.deleteOrder('order-007');
    await data.deleteCustomer('customer-a');
    expect((await data.load()).customers).toHaveLength(
      before.customers.length - 1,
    );
    expectConsistent(await data.load());
  });

  it.each([
    ['displayName', 'A'],
    ['displayName', 12],
    ['email', 42],
    ['notes', 'x'.repeat(1001)],
    ['notes', false],
    ['phone', '0'.repeat(51)],
    ['phone', 123],
  ])('rejects invalid customer field %s', async (key, value) => {
    const data = source();
    const before = await data.load();
    const input = { ...newCustomer(), [key]: value };
    await expectValidation(data.saveCustomer(input), key);
    expect(await data.load()).toEqual(before);
  });
});

describe('Order CRUD and workflow', () => {
  it('creates, reads, edits and deletes an order and updates derived statistics', async () => {
    const data = source();
    const initial = await data.load();
    const created = await data.saveOrder(newOrder());
    expect(created).toMatchObject({
      title: 'Neuer Demo-Auftrag',
      status: 'new',
      priceCents: null,
      revision: 0,
    });
    expect(await data.getOrder(created.id)).toEqual(created);
    expect(
      (await data.load({ kind: 'orders', id: created.id })).summary
        ?.totalOrders,
    ).toBe(13);
    const edited = await data.saveOrder(
      { ...newOrder(), status: 'in_progress', priceCents: 0 },
      created.id,
    );
    expect(edited).toMatchObject({
      id: created.id,
      createdAt: created.createdAt,
      revision: 1,
      priceCents: 0,
    });
    const snapshot = await data.load();
    expect(snapshot.summary?.countsByStatus.in_progress).toBe(5);
    expect(snapshot.summary?.recentOrders[0]?.id).toBe(created.id);
    expectConsistent(snapshot);
    await data.deleteOrder(created.id);
    expect((await data.load()).summary?.countsByStatus).toEqual(
      initial.summary?.countsByStatus,
    );
    expect((await data.load()).summary?.totalOrders).toBe(12);
  });

  it.each(
    statuses.flatMap((from) => statuses.map((to) => [from, to] as const)),
  )('enforces workflow %s → %s at the source boundary', async (from, to) => {
    const data = source();
    const initial = await data.load();
    const order = initial.orders.find((item) => item.status === from)!;
    if (Math.abs(statuses.indexOf(from) - statuses.indexOf(to)) <= 1) {
      await expect(
        data.saveOrder({ ...order, status: to }, order.id),
      ).resolves.toMatchObject({ status: to });
      expectConsistent(await data.load());
    } else {
      await expectValidation(
        data.saveOrder({ ...order, status: to }, order.id),
        'status',
      );
      expect(await data.load()).toEqual(initial);
    }
  });

  it.each([
    ['title', '', 'title'],
    ['title', 42, 'title'],
    ['customerId', 'unknown', 'customerId'],
    ['service', 'unknown', 'service'],
    ['status', 'review', 'status'],
    ['priceCents', -1, 'price'],
    ['priceCents', 0.5, 'price'],
    ['priceCents', NaN, 'price'],
    ['priceCents', Infinity, 'price'],
    ['priceCents', 100_000_000, 'price'],
    ['priceCents', '100', 'price'],
    ['priceCents', undefined, 'price'],
    ['currency', 'USD', 'currency'],
    ['dueAt', 'not-a-date', 'dueDate'],
    ['dueAt', '2035-02-30T12:00:00.000Z', 'dueDate'],
    ['dueAt', false, 'dueDate'],
    ['description', 'x'.repeat(2001), 'description'],
    ['description', 12, 'description'],
  ])('rejects invalid order input %s=%s', async (key, value, field) => {
    const data = source();
    const before = await data.load();
    const input = { ...newOrder(), [key]: value };
    await expectValidation(data.saveOrder(input), field);
    expect(await data.load()).toEqual(before);
  });

  it.each([null, 0, 29, 99_999_999])(
    'stores the exact price %s without conflating null and zero',
    async (priceCents) => {
      const data = source();
      const saved = await data.saveOrder({ ...newOrder(), priceCents });
      expect((await data.getOrder(saved.id)).priceCents).toBe(priceCents);
    },
  );

  it('allows reassignment and protects the new customer relationship', async () => {
    const data = source();
    const customer = await data.saveCustomer(newCustomer());
    const order = await data.getOrder('order-001');
    await data.saveOrder({ ...order, customerId: customer.id }, order.id);
    await expect(data.deleteCustomer(customer.id)).rejects.toMatchObject({
      code: 'CUSTOMER_HAS_ORDERS',
    });
    expectConsistent(await data.load());
  });
});

describe('Isolation, invalid inputs and asynchronous lifecycle', () => {
  it('keeps separate instances independent and returns defensive copies', async () => {
    const first = source();
    const second = source();
    const baseline = await second.load();
    const snapshot = await first.load();
    snapshot.customers[0]!.displayName = 'Changed externally';
    snapshot.summary!.countsByStatus.new = 999;
    const returned = await first.saveCustomer(newCustomer());
    returned.displayName = 'Changed externally';
    const detail = await first.getOrder('order-001');
    detail.title = 'Changed externally';
    expect((await first.load()).customers[0]?.displayName).toBe('Demo-Kunde A');
    expect((await first.getCustomer(returned.id)).displayName).toBe(
      'Demo-Kunde G',
    );
    expect((await first.getOrder('order-001')).title).toBe('Porträt-Retusche');
    expect(await second.load()).toEqual(baseline);
    expectConsistent(await first.load());
  });

  it('captures input before the async boundary and ignores injected metadata', async () => {
    const data = source();
    const input = {
      ...newCustomer(),
      id: 'injected',
      revision: 99,
      createdAt: '2099-01-01T00:00:00.000Z',
    };
    const pending = data.saveCustomer(input);
    input.displayName = 'Changed after calling';
    const saved = await pending;
    expect(saved.id).not.toBe('injected');
    expect(saved.revision).toBe(0);
    expect(saved.displayName).toBe('Demo-Kunde G');
    expect(saved.createdAt).toBe('2035-07-15T10:00:00.001Z');
  });

  it.each([null, [], undefined, 42])(
    'rejects malformed top-level input %s with a German error',
    async (input) => {
      const data = source();
      await expect(
        data.saveCustomer(input as unknown as CustomerInput),
      ).rejects.toBeInstanceOf(DemoError);
      await expect(
        data.saveOrder(input as unknown as OrderInput),
      ).rejects.toMatchObject({
        message: 'Bitte prüfe die markierten Felder.',
      });
    },
  );

  const invalidOperations: [
    string,
    (data: DemoDataSource, id: string) => Promise<unknown>,
    string,
  ][] = [
    ['read customer', (data, id) => data.getCustomer(id), 'CUSTOMER_NOT_FOUND'],
    [
      'edit customer',
      (data, id) => data.saveCustomer(newCustomer(), id),
      'CUSTOMER_NOT_FOUND',
    ],
    [
      'delete customer',
      (data, id) => data.deleteCustomer(id),
      'CUSTOMER_NOT_FOUND',
    ],
    ['read order', (data, id) => data.getOrder(id), 'ORDER_NOT_FOUND'],
    [
      'edit order',
      (data, id) => data.saveOrder(newOrder(), id),
      'ORDER_NOT_FOUND',
    ],
    ['delete order', (data, id) => data.deleteOrder(id), 'ORDER_NOT_FOUND'],
  ];
  it.each(invalidOperations)(
    'rejects %s for unknown and empty IDs without creating data',
    async (_label, operation, code) => {
      const data = source();
      const before = await data.load();
      for (const id of ['unknown', ''])
        await expect(operation(data, id)).rejects.toMatchObject({ code });
      expect(await data.load()).toEqual(before);
    },
  );

  it('returns meaningful errors for unknown detail selections', async () => {
    await expect(
      source().load({ kind: 'orders', id: 'unknown' }),
    ).rejects.toMatchObject({ code: 'ORDER_NOT_FOUND' });
    await expect(
      source().load({ kind: 'customers', id: 'unknown' }),
    ).rejects.toMatchObject({ code: 'CUSTOMER_NOT_FOUND' });
  });

  it('resets edits, additions, deletions, summary and ID sequence with a new generation', async () => {
    const data = source();
    const initial = await data.load();
    const customer = await data.saveCustomer(newCustomer());
    await data.saveOrder({ ...newOrder(), customerId: customer.id });
    await data.saveCustomer(
      { ...newCustomer(), displayName: 'Changed' },
      'customer-a',
    );
    const order = await data.getOrder('order-002');
    await data.saveOrder({ ...order, status: 'completed' }, order.id);
    await data.deleteOrder('order-001');
    data.reset();
    expect(data.generation).toBe(1);
    expect(await data.load()).toEqual(initial);
    const next = await data.saveCustomer(newCustomer());
    expect(next.id).toBe('session-1-customer-1');
    expect(next.id).not.toBe(customer.id);
    await expect(
      data.saveCustomer(newCustomer(), customer.id),
    ).rejects.toMatchObject({ code: 'CUSTOMER_NOT_FOUND' });
  });

  const staleOperations: [
    string,
    (data: DemoDataSource) => Promise<unknown>,
  ][] = [
    ['load', (data) => data.load()],
    ['get customer', (data) => data.getCustomer('customer-a')],
    ['get order', (data) => data.getOrder('order-001')],
    ['create customer', (data) => data.saveCustomer(newCustomer())],
    ['edit customer', (data) => data.saveCustomer(newCustomer(), 'customer-a')],
    ['create order', (data) => data.saveOrder(newOrder())],
    ['edit order', (data) => data.saveOrder(newOrder(), 'order-003')],
    ['delete order', (data) => data.deleteOrder('order-001')],
    ['delete customer', (data) => data.deleteCustomer('customer-a')],
  ];
  it.each(staleOperations)(
    'rejects stale %s started before reset',
    async (_label, operation) => {
      const data = source();
      const initial = await data.load();
      const pending = operation(data);
      data.reset();
      await expect(pending).rejects.toMatchObject({ code: 'STALE_SESSION' });
      expect(await data.load()).toEqual(initial);
    },
  );

  it('accepts a new write while rejecting an old pending write after reset', async () => {
    const data = source();
    const old = data.saveCustomer({
      ...newCustomer(),
      displayName: 'Old request',
    });
    data.reset();
    const fresh = data.saveCustomer({
      ...newCustomer(),
      displayName: 'New request',
    });
    await expect(old).rejects.toMatchObject({ code: 'STALE_SESSION' });
    expect(await fresh).toMatchObject({
      id: 'session-1-customer-1',
      displayName: 'New request',
    });
    expect((await data.load()).customers).toHaveLength(7);
  });

  it('aborts loads and disposes pending and future operations', async () => {
    const data = source();
    const controller = new AbortController();
    const pending = data.load(undefined, controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
    await expect(data.load(undefined, controller.signal)).rejects.toMatchObject(
      { code: 'CANCELLED' },
    );
    const writing = data.saveCustomer(newCustomer());
    data.dispose();
    await expect(writing).rejects.toMatchObject({ code: 'DISPOSED' });
    await expect(data.load()).rejects.toMatchObject({ code: 'DISPOSED' });
    expect(() => data.reset()).toThrow(DemoError);
  });

  it('preserves referential integrity for concurrent writes and deletions in either order', async () => {
    const data = source();
    const customer = await data.saveCustomer(newCustomer());
    const adding = data.saveOrder({ ...newOrder(), customerId: customer.id });
    const deleting = data.deleteCustomer(customer.id);
    await adding;
    await expect(deleting).rejects.toMatchObject({
      code: 'CUSTOMER_HAS_ORDERS',
    });
    const other = await data.saveCustomer(newCustomer());
    const removing = data.deleteCustomer(other.id);
    const invalid = data.saveOrder({ ...newOrder(), customerId: other.id });
    await removing;
    await expect(invalid).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expectConsistent(await data.load());
  });

  it('uses no network, email transport or browser persistence during CRUD and reset', async () => {
    const fetch = vi.fn();
    const open = vi.fn();
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('indexedDB', { open });
    const read = vi.spyOn(Storage.prototype, 'getItem');
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const data = source();
    const customer = await data.saveCustomer(newCustomer());
    const order = await data.saveOrder({
      ...newOrder(),
      customerId: customer.id,
    });
    await data.load();
    await data.deleteOrder(order.id);
    await data.deleteCustomer(customer.id);
    data.reset();
    expect(fetch).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });
});

describe('Session clock', () => {
  it('advances timestamps monotonically even if the injected clock moves backwards', async () => {
    let now = new Date(anchor);
    const data = createDemoSource({ clock: () => now });
    const first = await data.saveCustomer(newCustomer());
    now = new Date('2035-07-14T10:00:00.000Z');
    const second = await data.saveCustomer(newCustomer(), first.id);
    expect(second.updatedAt > first.updatedAt).toBe(true);
    expectConsistent(await data.load());
  });

  it('refreshes deadline calculations when time passes without changing order timestamps', async () => {
    let now = new Date(anchor);
    const data = createDemoSource({ clock: () => now });
    const initial = await data.load();
    now = new Date('2035-07-25T10:00:00.000Z');
    const later = await data.load();
    expect(later.orders).toEqual(initial.orders);
    expect(later.asOf).toBe(now.toISOString());
    expect(later.summary?.overdueCount).toBeGreaterThan(
      initial.summary?.overdueCount ?? 0,
    );
    expectConsistent(later);
    data.reset();
    expect(data.sessionStartedAt).toBe(now.toISOString());
    const reset = await data.load();
    expect(reset.summary?.overdueCount).toBe(2);
    expect(reset.summary?.dueSoonCount).toBe(5);
    expect(reset.orders[0]?.createdAt).not.toBe(initial.orders[0]?.createdAt);
  });

  it('rejects invalid clocks without partially resetting or writing', async () => {
    let now = new Date(anchor);
    const data = createDemoSource({ clock: () => now });
    const saved = await data.saveCustomer(newCustomer());
    now = new Date(NaN);
    expect(() => data.reset()).toThrow(DemoError);
    await expect(data.saveCustomer(newCustomer())).rejects.toMatchObject({
      code: 'INVALID_CLOCK',
    });
    expect(data.generation).toBe(0);
    now = new Date(anchor);
    expect(await data.getCustomer(saved.id)).toEqual(saved);
    expect(() => createDemoSource({ clock: () => new Date(NaN) })).toThrow(
      DemoError,
    );
  });
});

describe('Queries and dashboard from live snapshots', () => {
  it('sorts titles and prices while keeping zero before unknown prices', async () => {
    const data = source();
    const zero = await data.saveOrder({
      ...newOrder(),
      title: 'Änderung Sortierprobe',
      priceCents: 0,
    });
    const missing = await data.saveOrder({
      ...newOrder(),
      title: 'Zweiter Sortierprobe-Auftrag',
    });
    const snapshot = await data.load();
    const base = parseOrderQuery(new URLSearchParams());
    const prices = filterOrders(snapshot, { ...base, sort: 'priceDesc' }).map(
      (item) => item.id,
    );
    expect(prices.indexOf(zero.id)).toBeLessThan(prices.indexOf(missing.id));
    const titles = filterOrders(snapshot, {
      ...base,
      sort: 'titleAsc',
      q: 'Sortierprobe',
    }).map((item) => item.title);
    expect(titles).toEqual([
      'Änderung Sortierprobe',
      'Zweiter Sortierprobe-Auftrag',
    ]);
  });

  it('supports an empty dataset and recalculates statistics when rebuilt', async () => {
    const data = source();
    const initial = await data.load();
    for (const order of initial.orders) await data.deleteOrder(order.id);
    for (const customer of initial.customers)
      await data.deleteCustomer(customer.id);
    const empty = await data.load();
    expect(empty.customers).toEqual([]);
    expect(empty.orders).toEqual([]);
    expect(empty.summary?.countsByStatus).toEqual({
      new: 0,
      in_progress: 0,
      review: 0,
      completed: 0,
    });
    expect(empty.summary?.recentOrders).toEqual([]);
    const customer = await data.saveCustomer(newCustomer());
    await data.saveOrder({ ...newOrder(), customerId: customer.id });
    const rebuilt = await data.load();
    expect(rebuilt.summary?.totalOrders).toBe(1);
    expectConsistent(rebuilt);
  });
  it('updates customer-name search, customer filters and dashboard after mutations', async () => {
    const data = source();
    await data.saveCustomer(
      { ...newCustomer(), displayName: 'Neuer Name' },
      'customer-a',
    );
    const snapshot = await data.load();
    const orders = filterOrders(snapshot, {
      ...parseOrderQuery(new URLSearchParams()),
      q: ' neuer name ',
    });
    expect(orders.map((item) => item.id).sort()).toEqual([
      'order-001',
      'order-007',
    ]);
    expect(
      filterOrders(snapshot, {
        ...parseOrderQuery(new URLSearchParams()),
        q: 'Demo-Kunde A',
      }),
    ).toEqual([]);
    expect(
      filterCustomers(
        snapshot,
        parseCustomerQuery(new URLSearchParams('q=neuer%20name&orders=open')),
      ),
    ).toHaveLength(1);
    const empty = await data.saveCustomer({
      ...newCustomer(),
      displayName: 'Änne Demo',
    });
    expect(
      filterCustomers(
        await data.load(),
        parseCustomerQuery(new URLSearchParams('orders=none')),
      ).map((item) => item.id),
    ).toEqual([empty.id]);
    const created = await data.saveOrder({
      ...newOrder(),
      customerId: empty.id,
    });
    const withOrder = await data.load();
    expect(
      filterCustomers(
        withOrder,
        parseCustomerQuery(new URLSearchParams('orders=none')),
      ),
    ).toEqual([]);
    expect(
      filterOrders(withOrder, {
        ...parseOrderQuery(new URLSearchParams()),
        sort: 'updatedDesc',
      })[0]?.id,
    ).toBe(created.id);
    expect(withOrder.summary).toEqual(dashboardSummary(withOrder));
    expect(summarize(withOrder).counts.new).toBe(4);
  });

  it('sorts German customer names in either direction without mutating records', async () => {
    const data = source();
    await data.saveCustomer({ ...newCustomer(), displayName: 'Änne Demo' });
    await data.saveCustomer({ ...newCustomer(), displayName: 'Zora Demo' });
    const snapshot = await data.load();
    const before = structuredClone(snapshot);
    const asc = filterCustomers(
      snapshot,
      parseCustomerQuery(new URLSearchParams()),
    );
    const desc = filterCustomers(
      snapshot,
      parseCustomerQuery(new URLSearchParams('sort=nameDesc')),
    );
    expect(asc[0]?.displayName).toBe('Änne Demo');
    expect(desc[0]?.displayName).toBe('Zora Demo');
    expect(snapshot).toEqual(before);
    expect(
      parseCustomerQuery(new URLSearchParams('sort=bad&orders=bad')),
    ).toEqual({ q: '', sort: 'nameAsc', orders: 'all' });
  });
});
