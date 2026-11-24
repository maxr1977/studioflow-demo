export const statuses = ['new', 'in_progress', 'review', 'completed'] as const;
export type OrderStatus = (typeof statuses)[number];
export const services = [
  'portrait',
  'event',
  'restoration',
  'retouching',
  'other',
] as const;
export type Service = (typeof services)[number];
export interface Customer {
  id: string;
  revision?: number;
  displayName: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface Order {
  id: string;
  revision?: number;
  title: string;
  customerId: string;
  service: Service;
  status: OrderStatus;
  description: string | null;
  priceCents: number | null;
  currency: 'EUR';
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
}
export type OrderInput = Omit<
  Order,
  'id' | 'revision' | 'createdAt' | 'updatedAt'
>;
export type CustomerInput = Omit<
  Customer,
  'id' | 'revision' | 'createdAt' | 'updatedAt'
>;
export interface StudioSnapshot {
  asOf: string;
  customers: Customer[];
  orders: Order[];
  summary?: DashboardSummary;
}
export interface DashboardSummary {
  asOf: string;
  totalOrders: number;
  countsByStatus: Record<OrderStatus, number>;
  dueSoonCount: number;
  overdueCount: number;
  recentOrders: Order[];
}
export interface DetailSelection {
  kind: 'orders' | 'customers';
  id: string;
}
export interface StudioDataSource {
  readonly generation?: number;
  dispose?(this: void): void;
  readonly mode?: 'memory';
  load(
    this: void,
    selection?: DetailSelection,
    signal?: AbortSignal,
  ): Promise<StudioSnapshot>;
  saveOrder?(this: void, value: OrderInput, id?: string): Promise<Order>;
  saveCustomer?(
    this: void,
    value: CustomerInput,
    id?: string,
  ): Promise<Customer>;
  deleteOrder?(this: void, id: string): Promise<void>;
  deleteCustomer?(this: void, id: string): Promise<void>;
}

export interface DemoDataSource extends StudioDataSource {
  readonly mode: 'memory';
  readonly generation: number;
  readonly sessionStartedAt: string;
  getCustomer(this: void, id: string): Promise<Customer>;
  getOrder(this: void, id: string): Promise<Order>;
  saveOrder(this: void, value: OrderInput, id?: string): Promise<Order>;
  saveCustomer(
    this: void,
    value: CustomerInput,
    id?: string,
  ): Promise<Customer>;
  deleteOrder(this: void, id: string): Promise<void>;
  deleteCustomer(this: void, id: string): Promise<void>;
  reset(this: void): void;
  dispose(this: void): void;
}
