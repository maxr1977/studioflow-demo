const app = '/app';
const orders = `${app}/orders`;
const customers = `${app}/customers`;
const privacy = '/datenschutz';
export const privacyObjectionId = 'widerspruch';

export const routes = {
  home: '/',
  login: '/login',
  impressum: '/impressum',
  privacy,
  privacyObjection: `${privacy}#${privacyObjectionId}`,
  dashboard: app,
  orders,
  newOrder: `${orders}/new`,
  order: (id: string) => `${orders}/${encodeURIComponent(id)}`,
  editOrder: (id: string) => `${orders}/${encodeURIComponent(id)}/edit`,
  customers,
  newCustomer: `${customers}/new`,
  customer: (id: string) => `${customers}/${encodeURIComponent(id)}`,
  editCustomer: (id: string) => `${customers}/${encodeURIComponent(id)}/edit`,
  newOrderForCustomer: (customerId?: string) =>
    `${orders}/new${customerId ? `?customer=${encodeURIComponent(customerId)}` : ''}`,
} as const;

export const routePatterns = {
  order: `${orders}/:orderId`,
  editOrder: `${orders}/:orderId/edit`,
  customer: `${customers}/:customerId`,
  editCustomer: `${customers}/:customerId/edit`,
} as const;
