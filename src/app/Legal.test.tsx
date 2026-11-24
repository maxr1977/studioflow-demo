import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createDemoSource } from '../data/demo-source';
import { demoCredentials } from '../content/session-de';
import { staticEntryTarget } from './static-entry';
import {
  productionSiteUrl,
  publicInformation,
  releaseBlockers,
} from '../config/public-information';

function Probe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output aria-label="Test-Adresse">
        {location.pathname + location.search}
      </output>
      <button
        onClick={() => {
          void navigate(-1);
        }}
      >
        Test zurück
      </button>
    </>
  );
}
function open(path = '/', state: unknown = null) {
  const sources: ReturnType<typeof createDemoSource>[] = [];
  const factory = vi.fn(() => {
    const source = createDemoSource({
      clock: () => new Date('2035-07-15T10:00:00Z'),
    });
    vi.spyOn(source, 'dispose');
    sources.push(source);
    return source;
  });
  render(
    <MemoryRouter initialEntries={[{ pathname: path, state }]}>
      <Probe />
      <App createSource={factory} />
    </MemoryRouter>,
  );
  return { sources, factory };
}
const ready = (name: string) =>
  screen.findByRole('heading', { level: 1, name });
async function enterRequested() {
  await ready('Demo-Zugang');
  fireEvent.change(screen.getByLabelText('Demo-E-Mail'), {
    target: { value: demoCredentials.email },
  });
  fireEvent.change(screen.getByLabelText('Demo-Passwort'), {
    target: { value: demoCredentials.password },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Demo starten' }));
}
function legalNav() {
  return within(
    screen.getByRole('navigation', { name: 'Rechtliche Informationen' }),
  );
}
afterEach(() => vi.unstubAllGlobals());

describe('Public legal information', () => {
  it.each([
    ['/impressum', 'Impressum'],
    ['/datenschutz', 'Datenschutzerklärung'],
  ])('opens %s without creating a session', async (path, title) => {
    const h = open(path);
    expect(await ready(title)).toBeVisible();
    expect(h.factory).not.toHaveBeenCalled();
    expect(
      screen.getByLabelText('Unvollständige rechtliche Angaben'),
    ).toHaveTextContent('Nicht zur Veröffentlichung freigegeben');
    expect(screen.queryByText(/\[OFFEN:/)).not.toBeInTheDocument();
    expect(screen.getByText('Maksym Rechyn')).toBeVisible();
    expect(
      screen.getByText(/Wormser Landstraße 169\s+67346 Speyer\s+Deutschland/),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'maxr19777@gmail.com' }),
    ).toHaveAttribute('href', 'mailto:maxr19777@gmail.com');
    expect(screen.getByRole('main')).toHaveFocus();
    expect(document.title).toContain(title);
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex,follow',
    );
    expect(
      document.querySelector('link[rel="canonical"]'),
    ).not.toBeInTheDocument();
  });

  it.each([
    '/',
    '/login',
    '/app',
    '/app/orders',
    '/app/customers',
    '/app/orders/order-001',
    '/app/customers/customer-a',
    '/app/orders/order-001/edit',
    '/app/customers/customer-a/edit',
    '/app/orders/new',
    '/app/customers/new',
    '/app/missing',
    '/missing',
  ])('exposes legal links on %s', async (path) => {
    open(path);
    if (path.startsWith('/app')) {
      await enterRequested();
      await waitFor(() =>
        expect(screen.getByLabelText('Test-Adresse')).toHaveTextContent(path),
      );
      await screen.findByRole('button', { name: 'Demo beenden' });
    }
    expect(legalNav().getByRole('link', { name: 'Impressum' })).toHaveAttribute(
      'href',
      '/impressum',
    );
    expect(
      legalNav().getByRole('link', { name: 'Datenschutz' }),
    ).toHaveAttribute('href', '/datenschutz');
  });

  it('preserves changed customer data, the source and return route through both legal pages', async () => {
    const h = open('/app/customers');
    await enterRequested();
    await ready('Kunden');
    fireEvent.click(screen.getByRole('link', { name: 'Neuer Kunde' }));
    await ready('Kunden anlegen');
    fireEvent.change(screen.getByRole('textbox', { name: /Anzeigename/ }), {
      target: { value: 'Legal QA Kunde' },
    });
    fireEvent.change(screen.getByLabelText('Demo-E-Mail'), {
      target: { value: 'legal@example.com' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
    );
    await ready('Legal QA Kunde');
    const route = screen.getByLabelText('Test-Adresse').textContent;
    fireEvent.click(legalNav().getByRole('link', { name: 'Impressum' }));
    await ready('Impressum');
    fireEvent.click(legalNav().getByRole('link', { name: 'Datenschutz' }));
    await ready('Datenschutzerklärung');
    fireEvent.click(
      screen.getAllByRole('link', { name: 'Zurück zur Demo' })[0]!,
    );
    await ready('Legal QA Kunde');
    expect(screen.getByLabelText('Test-Adresse').textContent).toBe(route);
    expect(h.factory).toHaveBeenCalledTimes(1);
    expect(h.sources[0]?.dispose).not.toHaveBeenCalled();
    expect((await h.sources[0]!.load()).customers).toHaveLength(7);
  });

  it('supports legal links before entry, after exit, and on public back navigation', async () => {
    open('/login');
    fireEvent.click(legalNav().getByRole('link', { name: 'Impressum' }));
    await ready('Impressum');
    fireEvent.click(screen.getByRole('link', { name: 'Demo-Zugang' }));
    await ready('Demo-Zugang');
    fireEvent.click(screen.getByRole('button', { name: 'Live-Demo starten' }));
    await ready('Studioübersicht');
    fireEvent.click(screen.getByRole('button', { name: 'Demo beenden' }));
    await ready('Mehr Überblick. Mehr Zeit für Fotografie.');
    fireEvent.click(legalNav().getByRole('link', { name: 'Datenschutz' }));
    await ready('Datenschutzerklärung');
    expect(
      screen.queryByRole('link', { name: 'Zurück zur Demo' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Test zurück' }));
    await ready('Mehr Überblick. Mehr Zeit für Fotografie.');
  });

  it.each(['/impressum/missing', '/datenschutz/missing'])(
    'keeps an invalid legal route %s on the public 404',
    async (path) => {
      const h = open(path);
      await ready('Diese Seite gibt es nicht.');
      expect(h.factory).not.toHaveBeenCalled();
      fireEvent.click(legalNav().getByRole('link', { name: 'Datenschutz' }));
      await ready('Datenschutzerklärung');
    },
  );

  it('does not access browser persistence, cookies or network while reading legal pages', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const read = vi.spyOn(Storage.prototype, 'getItem');
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const cookieRead = vi.spyOn(document, 'cookie', 'get');
    const cookieWrite = vi.spyOn(document, 'cookie', 'set');
    const openDatabase = vi.fn();
    vi.stubGlobal('indexedDB', { open: openDatabase });
    open('/impressum');
    await ready('Impressum');
    fireEvent.click(legalNav().getByRole('link', { name: 'Datenschutz' }));
    await ready('Datenschutzerklärung');
    for (const spy of [
      fetch,
      read,
      write,
      cookieRead,
      cookieWrite,
      openDatabase,
    ])
      expect(spy).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getByText(/keine pauschale Speicherfrist/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/IP-Adresse und technische Anfragedaten/),
    ).toBeInTheDocument();
  });

  it('restores landing metadata with the configured project-site URL', async () => {
    open('/datenschutz');
    await ready('Datenschutzerklärung');
    expect(document.querySelector('meta[property="og:title"]')).toHaveAttribute(
      'content',
      'Datenschutzerklärung · StudioFlow Demo',
    );
    fireEvent.click(screen.getByRole('link', { name: 'Startseite' }));
    await ready('Mehr Überblick. Mehr Zeit für Fotografie.');
    expect(
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute('content'),
    ).toContain('Mehr Überblick');
    expect(document.querySelectorAll('meta[name="description"]')).toHaveLength(
      1,
    );
    expect(document.querySelector('meta[property="og:url"]')).toHaveAttribute(
      'content',
      publicInformation.siteUrl,
    );
    expect(document.querySelector('meta[property="og:image"]')).toHaveAttribute(
      'content',
      `${publicInformation.siteUrl}images/studio-dashboard.webp`,
    );
  });

  it('keeps legal navigation from reinitializing an already modified source', async () => {
    const h = open('/login');
    fireEvent.click(screen.getByRole('button', { name: 'Live-Demo starten' }));
    await ready('Studioübersicht');
    await act(async () => {
      await h.sources[0]!.deleteOrder('order-001');
    });
    fireEvent.click(legalNav().getByRole('link', { name: 'Datenschutz' }));
    await ready('Datenschutzerklärung');
    fireEvent.click(
      screen.getAllByRole('link', { name: 'Zurück zur Demo' })[0]!,
    );
    await ready('Studioübersicht');
    expect(
      within(screen.getByRole('article', { name: 'Alle Aufträge' })).getByText(
        '11',
      ),
    ).toBeVisible();
    expect(h.factory).toHaveBeenCalledTimes(1);
  });
});

describe('Static entries and release configuration', () => {
  it.each([
    ['/impressum', '', '/', '/#/impressum'],
    ['/datenschutz/', '', '/', '/#/datenschutz'],
    [
      '/portfolio/demo/impressum/index.html',
      '',
      '/portfolio/demo/',
      '/portfolio/demo/#/impressum',
    ],
    [
      '/portfolio/demo/datenschutz/',
      '',
      '/portfolio/demo/',
      '/portfolio/demo/#/datenschutz',
    ],
    ['/portfolio/demo/', '#/impressum', '/portfolio/demo/', null],
    ['/index.html', '', '/', null],
    ['/impressum/missing', '', '/', '/#/impressum/missing'],
  ])('normalizes %s without a network redirect', (path, hash, base, expected) =>
    expect(staticEntryTarget(path, hash, base)).toBe(expected),
  );
  it('blocks the real incomplete configuration and placeholder substitutions', () => {
    expect(releaseBlockers()).not.toContain(
      'Bestätigte HTTPS-Produktionsadresse',
    );
    expect(releaseBlockers()).toContain(
      'SHA-256-Freigabe der aktuellen Demo-Rechtstexte',
    );
    expect(releaseBlockers()).toContain(
      'Abschließende Prüfung von Impressum, Datenschutz und Hosting',
    );
    expect(releaseBlockers()).toContain(
      'Rechtliche Bewertung: § 5 DDG, § 18 MStV, DSGVO-Interessenabwägung und GitHub-/Gmail-Rollen',
    );
    expect(
      releaseBlockers({
        ...publicInformation,
        operator: [{ key: 'name', label: 'Name', value: '[OFFEN: name]' }],
      }),
    ).toContain('Name');
  });
  it.each([
    'https://localhost/',
    'https://127.0.0.1/',
    'https://studioflow.invalid/',
    'http://portfolio.de/',
    'https://name:secret@portfolio.de/',
    'https://portfolio.de/?q=1',
  ])('does not use unsuitable production URL %s', (url) =>
    expect(productionSiteUrl(url)).toBeNull(),
  );
});
