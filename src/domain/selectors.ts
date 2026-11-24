import {
  statuses,
  type Customer,
  type DashboardSummary,
  type Order,
  type OrderStatus,
  type StudioSnapshot,
} from './types.js';
export type DeadlineFilter = 'all' | 'soon' | 'overdue';
export type OrderSort = 'dueAsc' | 'updatedDesc' | 'titleAsc' | 'priceDesc';
export interface OrderQuery {
  q: string;
  status: OrderStatus | 'all';
  deadline: DeadlineFilter;
  sort: OrderSort;
}
export function deadlineState(order: Order, asOf: string): DeadlineFilter {
  if (!order.dueAt || order.status === 'completed') return 'all';
  const due = Date.parse(order.dueAt),
    now = Date.parse(asOf);
  if (due < now) return 'overdue';
  return due <= now + 7 * 86_400_000 ? 'soon' : 'all';
}
export function summarize(snapshot: StudioSnapshot) {
  const counts = { new: 0, in_progress: 0, review: 0, completed: 0 };
  for (const order of snapshot.orders) counts[order.status]++;
  const byDeadline = (a: Order, b: Order) =>
    (a.dueAt ?? '').localeCompare(b.dueAt ?? '') || a.id.localeCompare(b.id);
  return {
    total: snapshot.orders.length,
    counts,
    dueSoon: snapshot.orders
      .filter((o) => deadlineState(o, snapshot.asOf) === 'soon')
      .sort(byDeadline),
    overdue: snapshot.orders
      .filter((o) => deadlineState(o, snapshot.asOf) === 'overdue')
      .sort(byDeadline),
    recent: [...snapshot.orders]
      .sort(
        (a, b) =>
          b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id),
      )
      .slice(0, 5),
  };
}
export function parseOrderQuery(params: URLSearchParams): OrderQuery {
  const status =
    statuses.find((value) => value === params.get('status')) ?? 'all';
  const sort =
    (['dueAsc', 'updatedDesc', 'titleAsc', 'priceDesc'] as const).find(
      (value) => value === params.get('sort'),
    ) ?? 'dueAsc';
  const deadline =
    (['all', 'soon', 'overdue'] as const).find(
      (value) => value === params.get('deadline'),
    ) ?? 'all';
  return { q: (params.get('q') ?? '').slice(0, 120), status, sort, deadline };
}
export function filterOrders(
  snapshot: StudioSnapshot,
  query: OrderQuery,
): Order[] {
  const search = query.q.trim().toLocaleLowerCase('de-DE');
  const names = new Map(
    snapshot.customers.map((customer) => [customer.id, customer.displayName]),
  );
  return snapshot.orders
    .filter(
      (order) =>
        (query.status === 'all' || order.status === query.status) &&
        (query.deadline === 'all' ||
          deadlineState(order, snapshot.asOf) === query.deadline) &&
        (!search ||
          `${order.title} ${names.get(order.customerId) ?? ''}`
            .toLocaleLowerCase('de-DE')
            .includes(search)),
    )
    .sort((a, b) => {
      let result = 0;
      if (query.sort === 'dueAsc')
        result = (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999');
      if (query.sort === 'updatedDesc')
        result = b.updatedAt.localeCompare(a.updatedAt);
      if (query.sort === 'titleAsc')
        result = a.title.localeCompare(b.title, 'de');
      if (query.sort === 'priceDesc')
        result = (b.priceCents ?? -1) - (a.priceCents ?? -1);
      return result || a.id.localeCompare(b.id);
    });
}
export function allowedStatuses(current: OrderStatus): OrderStatus[] {
  const index = statuses.indexOf(current);
  return statuses.filter((_, candidate) => Math.abs(candidate - index) <= 1);
}

export function dashboardSummary(snapshot: StudioSnapshot): DashboardSummary {
  const summary = summarize(snapshot);
  return {
    asOf: snapshot.asOf,
    totalOrders: summary.total,
    countsByStatus: summary.counts,
    dueSoonCount: summary.dueSoon.length,
    overdueCount: summary.overdue.length,
    recentOrders: summary.recent,
  };
}

export interface CustomerQuery {
  q: string;
  sort: 'nameAsc' | 'nameDesc';
  orders: 'all' | 'open' | 'none';
}

export function parseCustomerQuery(params: URLSearchParams): CustomerQuery {
  const orders =
    (['all', 'open', 'none'] as const).find(
      (value) => value === params.get('orders'),
    ) ?? 'all';
  return {
    q: (params.get('q') ?? '').slice(0, 120),
    sort: params.get('sort') === 'nameDesc' ? 'nameDesc' : 'nameAsc',
    orders,
  };
}

// Extracted from Customers.tsx; kept pure so list and detail views share records.
export function filterCustomers(
  snapshot: StudioSnapshot,
  query: CustomerQuery,
): Customer[] {
  const search = query.q.trim().toLocaleLowerCase('de-DE');
  const withOrders = new Set(snapshot.orders.map((order) => order.customerId));
  const withOpenOrders = new Set(
    snapshot.orders
      .filter((order) => order.status !== 'completed')
      .map((order) => order.customerId),
  );
  return snapshot.customers
    .filter(
      (customer) =>
        `${customer.displayName} ${customer.email ?? ''}`
          .toLocaleLowerCase('de-DE')
          .includes(search) &&
        (query.orders === 'all' ||
          (query.orders === 'open'
            ? withOpenOrders.has(customer.id)
            : !withOrders.has(customer.id))),
    )
    .sort((a, b) => {
      const names = a.displayName.localeCompare(b.displayName, 'de');
      return (
        (query.sort === 'nameDesc' ? -names : names) || a.id.localeCompare(b.id)
      );
    });
}
