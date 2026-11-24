import { deadlineFromDate } from '../domain/format';
import { offsetBerlinDate, readClock } from '../domain/clock';
import { DemoError } from '../domain/DemoError';
import type { Customer, Order, StudioSnapshot } from '../domain/types';
function createCustomers(day: (offset: number) => string): Customer[] {
  return ['A', 'B', 'C', 'D', 'E', 'F'].map((letter, index) => ({
    id: `customer-${letter.toLowerCase()}`,
    revision: 0,
    displayName: `Demo-Kunde ${letter}`,
    email: `kunde-${letter.toLowerCase()}@example.invalid`,
    phone: null,
    notes: 'Fiktiver Kontakt für die StudioFlow-Demonstration.',
    createdAt: day(-30 + index),
    updatedAt: day(-5 + index),
  }));
}
type FixtureOrder = [
  string,
  string,
  string,
  Order['service'],
  Order['status'],
  number | null,
  number | null,
];
const records: FixtureOrder[] = [
  ['001', 'Porträt-Retusche', 'a', 'retouching', 'in_progress', 2, 14900],
  ['002', 'Altfoto-Restaurierung', 'b', 'restoration', 'review', 4, 8900],
  ['003', 'Studio-Porträt', 'c', 'portrait', 'new', 6, 24900],
  ['004', 'Event-Bildauswahl', 'd', 'event', 'in_progress', -2, 17900],
  [
    '005',
    'Produktfotos · Retusche',
    'e',
    'retouching',
    'in_progress',
    1,
    12900,
  ],
  ['006', 'Album-Restaurierung', 'f', 'restoration', 'new', 10, null],
  ['007', 'Business-Porträt', 'a', 'portrait', 'completed', -4, 19900],
  ['008', 'Farbkorrektur · Porträtserie', 'c', 'retouching', 'review', 0, 9900],
  ['009', 'Eventserie · Bildbearbeitung', 'b', 'event', 'completed', -5, 34900],
  ['010', 'Shooting-Vorbereitung', 'd', 'other', 'new', null, 49900],
  ['011', 'Porträt-Finish', 'e', 'portrait', 'in_progress', -1, 15900],
  [
    '012',
    'Archivfoto · Restaurierung',
    'f',
    'restoration',
    'completed',
    null,
    5900,
  ],
];
export function createDemoSnapshot(sessionStartedAt: string): StudioSnapshot {
  const asOf = readClock(() => new Date(sessionStartedAt));
  if (asOf !== sessionStartedAt) throw new DemoError('INVALID_CLOCK');
  const day = (offset: number) =>
    new Date(Date.parse(asOf) + offset * 86_400_000).toISOString();
  function due(offset: number | null): string | null {
    if (offset === null) return null;
    const deadline = deadlineFromDate(offsetBerlinDate(asOf, offset));
    if (!deadline) throw new DemoError('INVALID_CLOCK');
    return deadline;
  }
  const customers = createCustomers(day);
  const orders: Order[] = records.map(
    ([id, title, customer, service, status, offset, priceCents], index) => ({
      id: `order-${id}`,
      revision: 0,
      title,
      customerId: `customer-${customer}`,
      service,
      status,
      description:
        'Fiktiver Fotoauftrag. Alle Angaben und Preise dienen ausschließlich der Demonstration.',
      priceCents,
      currency: 'EUR',
      dueAt: due(offset),
      createdAt: day(index >= 9 ? index - 12 : -14 + index),
      updatedAt: new Date(Date.parse(asOf) - index * 3_600_000).toISOString(),
    }),
  );
  return {
    asOf,
    customers,
    orders,
  };
}
