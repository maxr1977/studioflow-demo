import { publicInformation } from '../config/public-information.ts';
import { legalNotice } from './legal-de.ts';

export function legalReviewText(): string {
  return (
    [
      'STUDIOFLOW DEMO — IMPRESSUM / DATENSCHUTZERKLÄRUNG',
      publicInformation.siteUrl,
      ...publicInformation.operator.map(
        (field) => `${field.label}: ${field.value ?? ''}`,
      ),
      legalNotice.updated,
      'IMPRESSUM',
      legalNotice.imprintHeading,
      ...legalNotice.imprint,
      'Zur Demonstration: Die Kunden und Aufträge sind fiktive Beispieldaten. Der Demo-Login erstellt kein Konto.',
      'DATENSCHUTZERKLÄRUNG',
      ...legalNotice.privacy.flatMap((section) => [
        section.title,
        ...section.paragraphs,
      ]),
      'QUELLEN',
      ...legalNotice.sources.map((source) => `${source.label}: ${source.url}`),
    ].join('\n\n') + '\n'
  );
}
