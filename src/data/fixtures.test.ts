import { describe, expect, it } from 'vitest';
import { DemoError } from '../domain/DemoError';
import { dateInputValue, deadlineFromDate } from '../domain/format';
import { summarize } from '../domain/selectors';
import {
  validateCustomerInput,
  validateOrderInput,
} from '../domain/validation';
import { createDemoSnapshot } from './fixtures';

describe('Session-relative fixtures', () => {
  it.each([
    ['2027-03-27T23:30:00.000Z', '2027-04-03', 5],
    ['2027-10-30T22:30:00.000Z', '2027-11-06', 4],
    ['2035-07-15T10:00:00.000Z', '2035-07-21', 5],
    ['2040-02-28T23:30:00.000Z', '2040-03-06', 5],
  ] as const)(
    'keeps fixture relationships and Berlin calendar deadlines at %s',
    (asOf, sixthDay, upcoming) => {
      const snapshot = createDemoSnapshot(asOf);
      expect(snapshot.customers).toHaveLength(6);
      expect(snapshot.orders).toHaveLength(12);
      expect(snapshot.asOf).toBe(asOf);
      expect(
        new Set(
          [...snapshot.customers, ...snapshot.orders].map((item) => item.id),
        ).size,
      ).toBe(18);
      for (const customer of snapshot.customers) {
        expect(validateCustomerInput(customer).errors).toEqual({});
        expect(
          customer.createdAt <= customer.updatedAt &&
            customer.updatedAt <= asOf,
        ).toBe(true);
      }
      for (const order of snapshot.orders) {
        expect(
          validateOrderInput(order, snapshot.customers, order.status).errors,
        ).toEqual({});
        const customer = snapshot.customers.find(
          (item) => item.id === order.customerId,
        );
        expect(customer).toBeDefined();
        expect(order.createdAt >= (customer?.createdAt ?? '')).toBe(true);
        expect(
          order.createdAt <= order.updatedAt && order.updatedAt <= asOf,
        ).toBe(true);
        if (order.dueAt) expect(order.dueAt > order.createdAt).toBe(true);
      }
      const selected = snapshot.orders.find(
        (order) => order.id === 'order-003',
      );
      expect(selected?.dueAt).toBe(deadlineFromDate(sixthDay));
      expect(selected?.dueAt && dateInputValue(selected.dueAt)).toBe(sixthDay);
      // Existing selector uses an exact 168-hour window. A 25-hour DST day can
      // place a sixth-calendar-day deadline just outside that window.
      expect(summarize(snapshot).dueSoon).toHaveLength(upcoming);
      expect(summarize(snapshot).overdue).toHaveLength(2);
      expect(
        snapshot.orders.some(
          (order) => Date.parse(asOf) - Date.parse(order.createdAt) <= 86400000,
        ),
      ).toBe(true);
    },
  );

  it('creates identical independent records from the same anchor', () => {
    const anchor = '2031-12-31T23:30:00.000Z';
    const first = createDemoSnapshot(anchor);
    const second = createDemoSnapshot(anchor);
    expect(first).toEqual(second);
    first.customers.splice(0);
    first.orders[0]!.title = 'Changed';
    expect(createDemoSnapshot(anchor)).toEqual(second);
  });

  it('rebases the entire dataset for a later session', () => {
    const first = createDemoSnapshot('2027-07-01T10:00:00.000Z');
    const later = createDemoSnapshot('2037-07-01T10:00:00.000Z');
    expect(first.orders.map((order) => order.status)).toEqual(
      later.orders.map((order) => order.status),
    );
    expect(first.orders.map((order) => order.updatedAt)).not.toEqual(
      later.orders.map((order) => order.updatedAt),
    );
    expect(summarize(later).counts).toEqual(summarize(first).counts);
    expect(summarize(later).overdue).toHaveLength(2);
    expect(summarize(later).dueSoon).toHaveLength(5);
  });

  it.each(['invalid', '2035-02-30T12:00:00.000Z'])(
    'rejects invalid anchor %s instead of rolling dates',
    (anchor) => {
      expect(() => createDemoSnapshot(anchor)).toThrow(DemoError);
    },
  );
});
