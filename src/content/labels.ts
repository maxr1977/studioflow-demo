import type { OrderStatus, Service } from '../domain/types';
export const statusLabels: Record<OrderStatus, string> = {
  new: 'Neu',
  in_progress: 'In Bearbeitung',
  review: 'Zur Prüfung',
  completed: 'Abgeschlossen',
};
export const serviceLabels: Record<Service, string> = {
  portrait: 'Porträtfotografie',
  event: 'Eventfotografie',
  restoration: 'Fotorestaurierung',
  retouching: 'Bildretusche',
  other: 'Sonstige Leistung',
};
