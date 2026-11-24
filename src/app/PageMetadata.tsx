import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  productionSiteUrl,
  publicInformation,
  releaseBlockers,
} from '../config/public-information';

const homeDescription =
  'Mehr Überblick. Mehr Zeit für Fotografie. StudioFlow organisiert Kunden, Aufträge und Fristen. Interaktive Portfolio-Demo ohne Registrierung.';
function routeInformation(path: string) {
  if (path === '/')
    return {
      title: 'StudioFlow Demo · Mehr Zeit für Fotografie',
      description: homeDescription,
    };
  if (path === '/impressum')
    return {
      title: 'Impressum · StudioFlow Demo',
      description:
        'Betreiber- und Kontaktinformationen für StudioFlow Demo. Unvollständige Angaben sind ausdrücklich gekennzeichnet.',
    };
  if (path === '/datenschutz')
    return {
      title: 'Datenschutzerklärung · StudioFlow Demo',
      description:
        'Informationen zu Hosting, lokalen Demodaten, Browser-Speicher und Datenschutzrechten bei StudioFlow Demo.',
    };
  if (path === '/login')
    return {
      title: 'Demo-Zugang · StudioFlow',
      description:
        'StudioFlow direkt ausprobieren oder den optionalen, ausdrücklich fiktiven Demo-Login erkunden. Kein echtes Konto.',
    };
  if (/^\/app(?:\/(?:orders|customers)(?:\/[^/]+(?:\/edit)?)?)?$/.test(path)) {
    const customer = path.startsWith('/app/customers');
    const order = path.startsWith('/app/orders');
    const title = path.endsWith('/new')
      ? customer
        ? 'Kunden anlegen'
        : 'Auftrag anlegen'
      : path.endsWith('/edit')
        ? customer
          ? 'Kunden bearbeiten'
          : 'Auftrag bearbeiten'
        : path === '/app/customers'
          ? 'Kunden'
          : path === '/app/orders'
            ? 'Aufträge'
            : customer
              ? 'Kundendetails'
              : order
                ? 'Auftragsdetails'
                : 'Studioübersicht';
    return {
      title: `${title} · StudioFlow Demo`,
      description:
        'Interaktive Studioverwaltung mit fiktiven Kunden und Aufträgen. Änderungen bleiben ausschließlich in der aktuellen Demo-Sitzung.',
    };
  }
  return {
    title: 'Seite nicht gefunden · StudioFlow Demo',
    description:
      'Diese Seite ist nicht verfügbar. Zurück zur StudioFlow-Demo und zu den öffentlichen rechtlichen Informationen.',
  };
}

function meta(name: string, content: string | null, property = false) {
  const attribute = property ? 'property' : 'name';
  const selector = `meta[${attribute}="${name}"]`;
  const previous = document.head.querySelector<HTMLMetaElement>(selector);
  if (content === null) {
    previous?.remove();
    return;
  }
  const element = previous ?? document.createElement('meta');
  element.setAttribute(attribute, name);
  element.content = content;
  if (!previous) document.head.append(element);
}

export function PageMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = routeInformation(pathname);
    const url = productionSiteUrl(publicInformation.siteUrl);
    const approved = releaseBlockers().length === 0;
    const landing = pathname === '/';
    document.title = page.title;
    meta('description', page.description);
    meta('robots', landing && approved ? 'index,follow' : 'noindex,follow');
    meta('og:title', page.title, true);
    meta('og:description', page.description, true);
    meta('og:type', 'website', true);
    meta('og:site_name', 'StudioFlow Demo', true);
    meta('og:locale', 'de_DE', true);
    meta('og:url', url && landing ? url : null, true);
    meta(
      'og:image',
      url && landing ? new URL('images/studio-dashboard.webp', url).href : null,
      true,
    );
    meta(
      'og:image:alt',
      url && landing
        ? 'StudioFlow Studioübersicht mit fiktiven Beispieldaten'
        : null,
      true,
    );
    const previous = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (url && landing) {
      const canonical = previous ?? document.createElement('link');
      canonical.rel = 'canonical';
      canonical.href = url;
      if (!previous) document.head.append(canonical);
    } else previous?.remove();
  }, [pathname]);
  return null;
}
