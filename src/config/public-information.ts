import information from './public-information.json' with { type: 'json' };

export interface InformationField {
  key: string;
  label: string;
  value: string | null;
}
export interface PublicInformation {
  siteUrl: string | null;
  reviewed: boolean;
  approvedLegalTextSha256?: string | null;
  publicationApproved?: boolean;
  publicSourceApproved?: boolean;
  browserQaApproved?: boolean;
  assetRightsApproved?: boolean;
  operator: InformationField[];
  additional: InformationField[];
  hosting: InformationField[];
}
export const publicInformation: PublicInformation = information;

export function productionSiteUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.hostname === 'localhost' ||
      /^(?:\d{1,3}\.){3}\d{1,3}$/.test(url.hostname) ||
      url.hostname.endsWith('.localhost') ||
      url.hostname.endsWith('.invalid') ||
      !url.hostname.includes('.')
    )
      return null;
    return url.href.endsWith('/') ? url.href : `${url.href}/`;
  } catch {
    return null;
  }
}

export function releaseBlockers(
  config: PublicInformation = publicInformation,
): string[] {
  const missing = [...config.operator, ...config.additional, ...config.hosting]
    .filter(
      (field) =>
        !field.value?.trim() ||
        /\[|\]|PLATZHALTER|TODO|AUSFÜLLEN/i.test(field.value),
    )
    .map((field) => field.label);
  if (!productionSiteUrl(config.siteUrl))
    missing.push('Bestätigte HTTPS-Produktionsadresse');
  if (!config.reviewed) {
    missing.push(
      'Abschließende Prüfung von Impressum, Datenschutz und Hosting',
      'Rechtliche Bewertung: § 5 DDG, § 18 MStV, DSGVO-Interessenabwägung und GitHub-/Gmail-Rollen',
    );
  }
  if (!config.approvedLegalTextSha256)
    missing.push('SHA-256-Freigabe der aktuellen Demo-Rechtstexte');
  if (!config.publicationApproved)
    missing.push(
      'Ausdrückliche Veröffentlichungserlaubnis für StudioFlow Demo',
    );
  if (!config.publicSourceApproved)
    missing.push('Review des sauberen öffentlichen Quellstands');
  if (!config.browserQaApproved)
    missing.push('Abgeschlossene aktuelle Playwright-Browserprüfung');
  if (!config.assetRightsApproved)
    missing.push(
      'Freigabe der sechs lokalen UI-Bilddateien und des Quellstands',
    );
  return missing;
}
