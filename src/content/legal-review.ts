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
      legalNotice.imprintIntro,
      legalNotice.imprintHeading,
      ...legalNotice.imprint,
      legalNotice.demoHeading,
      `${legalNotice.demoText} Datenschutzerklärung.`,
      legalNotice.imprintSourcesHeading,
      ...legalNotice.sources
        .slice(0, 2)
        .map((source) => `${source.label}: ${source.url}`),
      'DATENSCHUTZERKLÄRUNG',
      legalNotice.privacyIntro,
      legalNotice.objection.title,
      ...legalNotice.objection.paragraphs,
      legalNotice.objection.contactLabel,
      ...legalNotice.privacy.flatMap((section) => [
        section.title,
        ...section.paragraphs,
      ]),
      legalNotice.privacySourcesHeading,
      ...legalNotice.sources
        .slice(2)
        .map((source) => `${source.label}: ${source.url}`),
    ].join('\n\n') + '\n'
  );
}
