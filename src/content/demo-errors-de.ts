export const demoErrorsDe = {
  BUSY: 'Bitte warte, bis der laufende Vorgang abgeschlossen ist.',
  READ_ONLY: 'Diese Datenquelle unterstützt keine Änderungen.',
  VALIDATION_ERROR: 'Bitte prüfe die markierten Felder.',
  CUSTOMER_NOT_FOUND: 'Dieser Demo-Kunde wurde nicht gefunden.',
  ORDER_NOT_FOUND: 'Dieser Demo-Auftrag wurde nicht gefunden.',
  CUSTOMER_HAS_ORDERS:
    'Dieser Kunde hat noch Aufträge und kann deshalb nicht gelöscht werden. Lösche oder ordne zuerst die zugehörigen Aufträge neu zu.',
  STALE_SESSION:
    'Die Demo wurde inzwischen zurückgesetzt. Diese Aktion wurde verworfen.',
  CANCELLED: 'Die Aktion wurde abgebrochen.',
  DISPOSED: 'Diese Demo-Sitzung wurde beendet. Starte eine neue Demo.',
  INVALID_CLOCK: 'Die Demo-Zeit konnte nicht bestimmt werden.',
  INVALID_SELECTION: 'Bitte einen gültigen Demo-Datensatz auswählen.',
} as const;

export const boundaryDe = {
  input: 'Bitte gültige Angaben übergeben.',
  field: 'Bitte einen gültigen Wert eingeben.',
  currency: 'Der Auftragswert muss in EUR angegeben werden.',
  phone: 'Die Telefonnummer darf höchstens 50 Zeichen enthalten.',
} as const;
