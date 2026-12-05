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
import { legalNotice } from '../content/legal-de';
import { legalReviewText } from '../content/legal-review';
import { demoCredentials } from '../content/session-de';
import { staticEntryTarget } from './static-entry';
import {
  productionSiteUrl,
  verifiedProductionSiteUrl,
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
    const draftNotice = screen.queryByLabelText(
      'Unvollständige rechtliche Angaben',
    );
    if (releaseBlockers().length)
      expect(draftNotice).toHaveTextContent(
        'Nicht zur Veröffentlichung freigegeben',
      );
    else expect(draftNotice).not.toBeInTheDocument();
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
    ['/', 'Mehr Überblick. Mehr Zeit für Fotografie.'],
    ['/login', 'Demo-Zugang'],
    ['/impressum', 'Impressum'],
    ['/missing', 'Diese Seite gibt es nicht.'],
  ])(
    'links from %s to the separate objection notice without a session',
    async (path, title) => {
      const { factory } = open(path);
      await ready(title);
      const link = screen.getByRole('link', {
        name: legalNotice.objection.title,
      });
      expect(link).toBeVisible();
      expect(link).toHaveAttribute('href', '/datenschutz#widerspruch');
      fireEvent.click(link);

      const notice = await screen.findByRole('region', {
        name: legalNotice.objection.title,
      });
      expect(notice).toHaveFocus();
      expect(
        within(notice).getByRole('link', {
          name: legalNotice.objection.contactLabel,
        }),
      ).toHaveAttribute(
        'href',
        `mailto:${publicInformation.operator.find((field) => field.key === 'email')?.value}`,
      );
      expect(factory).not.toHaveBeenCalled();
    },
  );

  it('presents the objection section before other privacy information and includes it in the legal digest', async () => {
    open('/datenschutz');
    await ready('Datenschutzerklärung');
    const notice = screen.getByRole('region', {
      name: legalNotice.objection.title,
    });
    const firstSection = screen.getByRole('heading', {
      name: '1. Verantwortlicher und Zweck',
    });
    expect(
      notice.compareDocumentPosition(firstSection) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(legalReviewText()).toContain(
      [
        legalNotice.objection.title,
        ...legalNotice.objection.paragraphs,
        legalNotice.objection.contactLabel,
      ].join('\n\n'),
    );
    expect(
      legalReviewText().match(/Widerspruchsrecht nach Art\. 21 DSGVO/g),
    ).toHaveLength(1);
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

  it('restores landing metadata and uses only a verified production origin', async () => {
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
    const url = verifiedProductionSiteUrl();
    const ogUrl = document.querySelector('meta[property="og:url"]');
    const ogImage = document.querySelector('meta[property="og:image"]');
    if (url) {
      expect(ogUrl).toHaveAttribute('content', url);
      expect(ogImage).toHaveAttribute(
        'content',
        new URL('images/studio-dashboard.webp', url).href,
      );
    } else {
      expect(ogUrl).not.toBeInTheDocument();
      expect(ogImage).not.toBeInTheDocument();
    }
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
  it('requires a dashboard-assigned Pages origin and explicit approvals before deployment', () => {
    const approved = {
      ...publicInformation,
      siteUrl: 'https://studioflow-demo.pages.dev/',
      assignedPagesHostname: 'studioflow-demo.pages.dev',
      reviewed: true,
      approvedLegalTextSha256: 'a'.repeat(64),
      publicationApproved: true,
      publicSourceApproved: true,
      browserQaApproved: true,
      assetRightsApproved: true,
    };
    expect(releaseBlockers(approved)).toEqual([]);
    expect(
      releaseBlockers({
        ...approved,
        assignedPagesHostname: null,
        reviewed: false,
        approvedLegalTextSha256: 'invalid',
        publicationApproved: false,
        publicSourceApproved: false,
        browserQaApproved: false,
        assetRightsApproved: false,
        operator: [{ key: 'name', label: 'Name', value: '[OFFEN: name]' }],
      }),
    ).toEqual([
      'Missing or incomplete public information: name',
      'Dashboard-assigned Pages hostname matching the HTTPS production URL',
      'Final factual review of the imprint, privacy notice, hosting and Gmail arrangement',
      'Owner approval of the current legal text SHA-256',
      'Explicit owner authorization to publish StudioFlow Demo',
      'Approval of the public source snapshot',
      'Pre-deployment browser QA of the candidate production build',
      'Rights approval for the source and six local UI images',
    ]);
  });
  it.each([
    ['studioflow-alt.pages.dev', 'https://studioflow-demo.pages.dev/'],
    [
      'e5367c1.studioflow-demo.pages.dev',
      'https://e5367c1.studioflow-demo.pages.dev/',
    ],
    ['studioflow-demo.pages.dev', 'http://studioflow-demo.pages.dev/'],
    ['studioflow-demo.pages.dev', 'https://studioflow-demo.pages.dev:8443/'],
  ])('rejects a project assignment of %s for %s', (hostname, siteUrl) => {
    expect(
      verifiedProductionSiteUrl({
        ...publicInformation,
        assignedPagesHostname: hostname,
        siteUrl,
      }),
    ).toBeNull();
  });
  it.each([
    'https://localhost/',
    'https://127.0.0.1/',
    'https://studioflow.invalid/',
    'http://portfolio.de/',
    'https://name:secret@portfolio.de/',
    'https://portfolio.de/?q=1',
    'https://portfolio.de/studioflow-demo/',
  ])('does not use unsuitable production URL %s', (url) =>
    expect(productionSiteUrl(url)).toBeNull(),
  );
});
