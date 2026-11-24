export const landingDe = {
  title: 'Mehr Überblick. Mehr Zeit für Fotografie.',
  navigation: [
    { id: 'funktionen', label: 'Funktionen' },
    { id: 'ablauf', label: 'Ablauf' },
    { id: 'demo', label: 'Die Demo' },
    { id: 'projekt', label: 'Das Projekt' },
  ],
  workflow: [
    { title: 'Kunde', body: 'Kontakt anlegen. Den Anfang machen.' },
    {
      title: 'Auftrag',
      body: 'Leistung, Preis und Frist festhalten.',
      status: 'new',
    },
    {
      title: 'Bearbeitung',
      body: 'Die Arbeit Schritt für Schritt voranbringen.',
      status: 'in_progress',
    },
    {
      title: 'Prüfung',
      body: 'Das Ergebnis noch einmal im Blick.',
      status: 'review',
    },
    {
      title: 'Abschluss',
      body: 'Fertigstellen. Den Überblick behalten.',
      status: 'completed',
    },
  ],
  demoActions: [
    'Dashboard und Fristen erkunden',
    'Fiktive Kunden und Aufträge anlegen',
    'Aufträge bearbeiten und Status ändern',
    'Suchen, filtern und sortieren',
    'Aktualisierte Kennzahlen beobachten',
    'Mit einem Reset von vorn beginnen',
  ],
} as const;
