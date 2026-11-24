import { DemoError } from '../domain/DemoError';
import { de } from './de';

export const demoDe = {
  stand: de.demoStand,
  saving: 'Wird übernommen …',
  save: de.save,
  savedOrder: de.orderEdited,
  savedCustomer: de.customerEdited,
  deletedOrder: 'Der Demo-Auftrag wurde für diese Sitzung gelöscht.',
  deletedCustomer: 'Der Demo-Kunde wurde für diese Sitzung gelöscht.',
  deletedMemory: 'Der Demo-Datensatz wurde für diese Sitzung gelöscht.',
  refreshFailed:
    'Die Änderung wurde übernommen. Bitte lade nur die Daten neu; sende die Änderung nicht erneut ab.',
  offline: de.offline,
  refresh: 'Daten neu laden',
  refreshForm: 'Daten neu laden',
  loading: de.loading,
  errorTitle: de.errorTitle,
  soonHint: de.dashboard.soonHint,
  overdueNote: de.orders.overdueNote,
  soonNote: de.orders.soonNote,
  noRecordsBody: de.orders.noRecordsBody,
  missingOrder: de.orders.notFoundBody,
  delete: 'Löschen',
  deleteTitle: 'Demo-Datensatz löschen?',
  deleteBody:
    'Der Datensatz wird aus dieser Demo-Sitzung entfernt. Kunden mit zugehörigen Aufträgen können nicht gelöscht werden.',
  deleting: 'Wird gelöscht …',
  cancel: de.cancel,
  privacy:
    'Bitte keine echten personenbezogenen oder vertraulichen Kundendaten eingeben. Alle Änderungen bleiben in diesem Tab; es werden keine E-Mails versendet.',
  home: 'Zur Startseite',
  customerSort: 'Kunden sortieren',
  nameAsc: 'Name A–Z',
  nameDesc: 'Name Z–A',
  customerFilter: 'Kunden filtern',
  allCustomers: 'Alle Kunden',
  openCustomers: 'Mit offenen Aufträgen',
  noOrders: 'Ohne Aufträge',
} as const;

export function demoErrorMessage(error: unknown): string {
  return error instanceof DemoError ? error.message : de.errorBody;
}

export function demoFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof DemoError) || error.code !== 'VALIDATION_ERROR')
    return {};
  const allowed = new Set([
    'title',
    'customerId',
    'service',
    'status',
    'dueDate',
    'price',
    'description',
    'displayName',
    'email',
    'notes',
  ]);
  return Object.fromEntries(
    Object.entries(error.fields).filter(([name]) => allowed.has(name)),
  );
}

export function requiresReadRefresh(error: unknown): boolean {
  return (
    error instanceof DemoError &&
    [
      'STALE_SESSION',
      'DISPOSED',
      'CUSTOMER_NOT_FOUND',
      'ORDER_NOT_FOUND',
    ].includes(error.code)
  );
}
