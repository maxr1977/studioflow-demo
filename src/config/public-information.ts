import information from './public-information.json' with { type: 'json' };

export interface InformationField {
  key: string;
  label: string;
  value: string | null;
}
export interface PublicInformation {
  siteUrl: string | null;
  assignedPagesHostname: string | null;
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
      url.pathname !== '/' ||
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

export function verifiedProductionSiteUrl(
  config: PublicInformation = publicInformation,
): string | null {
  const hostname = config.assignedPagesHostname;
  if (
    !hostname ||
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.pages\.dev$/.test(hostname)
  )
    return null;
  const origin = `https://${hostname}/`;
  return config.siteUrl === origin &&
    productionSiteUrl(config.siteUrl) === origin
    ? origin
    : null;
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
    .map((field) => `Missing or incomplete public information: ${field.key}`);
  if (!verifiedProductionSiteUrl(config))
    missing.push(
      'Dashboard-assigned Pages hostname matching the HTTPS production URL',
    );
  if (!config.reviewed)
    missing.push(
      'Final factual review of the imprint, privacy notice, hosting and Gmail arrangement',
    );
  if (!/^[a-f0-9]{64}$/.test(config.approvedLegalTextSha256 ?? ''))
    missing.push('Owner approval of the current legal text SHA-256');
  if (!config.publicationApproved)
    missing.push('Explicit owner authorization to publish StudioFlow Demo');
  if (!config.publicSourceApproved)
    missing.push('Approval of the public source snapshot');
  if (!config.browserQaApproved)
    missing.push('Pre-deployment browser QA of the candidate production build');
  if (!config.assetRightsApproved)
    missing.push('Rights approval for the source and six local UI images');
  return missing;
}
