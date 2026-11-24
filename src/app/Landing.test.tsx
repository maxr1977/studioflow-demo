import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { landingDe } from '../content/landing-de';
import { sessionDe } from '../content/session-de';
import { createDemoSource } from '../data/demo-source';

function RouteProbe() {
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
      <button
        onClick={() => {
          void navigate(1);
        }}
      >
        Test vorwärts
      </button>
    </>
  );
}

function open(path = '/') {
  const sources: ReturnType<typeof createDemoSource>[] = [];
  const createSource = vi.fn(() => {
    const source = createDemoSource({
      clock: () => new Date('2035-07-15T10:00:00Z'),
    });
    vi.spyOn(source, 'dispose');
    sources.push(source);
    return source;
  });
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <RouteProbe />
      <App createSource={createSource} />
    </MemoryRouter>,
  );
  return { ...view, createSource, sources };
}

describe('Product landing page', () => {
  it('renders the real product story without starting a demo source', () => {
    const { createSource } = open();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { name: landingDe.title }),
    ).toBeVisible();
    for (const id of ['funktionen', 'ablauf', 'demo', 'projekt'])
      expect(document.getElementById(id)).toBeInTheDocument();
    expect(screen.getByLabelText('Verwendete Technologien')).toHaveTextContent(
      'ReactTypeScriptViteCSS Modules',
    );
    expect(screen.getByLabelText('Hinweise zur Demo')).toHaveTextContent(
      'keine echten personenbezogenen',
    );
    expect(screen.getByLabelText('Hinweise zur Demo')).toHaveTextContent(
      'beim Neuladen oder Beenden verloren',
    );
    expect(createSource).not.toHaveBeenCalled();
  });

  it('uses local authentic previews with mobile sources and defers secondary images', () => {
    open();
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(3);
    expect(images[0]).toHaveAttribute('loading', 'eager');
    expect(images[0]).toHaveAttribute('fetchpriority', 'high');
    for (const image of images) {
      expect(
        image.getAttribute('src')?.replace(import.meta.env.BASE_URL, '/'),
      ).toMatch(/^\/images\/studio-(dashboard|orders|customers)\.webp$/);
      expect(image.getAttribute('alt')).toContain('fiktiven Beispieldaten');
      expect(image.closest('picture')?.querySelector('source')).toHaveAttribute(
        'media',
        '(max-width: 599px)',
      );
    }
    expect(images[1]).toHaveAttribute('loading', 'lazy');
    expect(images[2]).toHaveAttribute('loading', 'lazy');
  });

  it('navigates between sections and restores the section with browser history', async () => {
    open();
    const nav = within(
      screen.getByRole('navigation', { name: 'Seitennavigation' }),
    );
    fireEvent.click(nav.getByRole('link', { name: 'Funktionen' }));
    expect(screen.getByLabelText('Test-Adresse')).toHaveTextContent(
      '/?section=funktionen',
    );
    expect(document.getElementById('funktionen')).toHaveFocus();
    fireEvent.click(nav.getByRole('link', { name: 'Das Projekt' }));
    expect(document.getElementById('projekt')).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Test zurück' }));
    await waitFor(() =>
      expect(document.getElementById('funktionen')).toHaveFocus(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Test vorwärts' }));
    await waitFor(() =>
      expect(document.getElementById('projekt')).toHaveFocus(),
    );
  });

  it('opens an externally supplied section URL without creating a session', () => {
    const h = open('/?section=ablauf');
    expect(document.getElementById('ablauf')).toHaveFocus();
    expect(h.createSource).not.toHaveBeenCalled();
  });

  it('opens and cancels the mobile menu with focus trapping and restoration', () => {
    open();
    const trigger = screen.getByRole('button', { name: 'Menü öffnen' });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const dialog = screen.getByRole('dialog', { name: 'StudioFlow entdecken' });
    const close = within(dialog).getByRole('button', {
      name: 'Menü schließen',
    });
    expect(close).toHaveFocus();
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(
      within(dialog).getByRole('button', { name: 'Live-Demo starten' }),
    ).toHaveFocus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes the mobile menu before focusing the requested section', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Menü öffnen' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: 'Die Demo',
      }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.getElementById('demo')).toHaveFocus();
    expect(screen.getByLabelText('Test-Adresse')).toHaveTextContent(
      '/?section=demo',
    );
  });

  it.each(['header', 'hero', 'demo', 'mobile'] as const)(
    'starts a new demo from the %s CTA',
    async (place) => {
      const h = open();
      const scope =
        place === 'header'
          ? screen.getByRole('banner')
          : place === 'hero'
            ? screen.getByRole('region', { name: landingDe.title })
            : place === 'demo'
              ? document.getElementById('demo')!
              : (() => {
                  fireEvent.click(
                    screen.getByRole('button', { name: 'Menü öffnen' }),
                  );
                  return screen.getByRole('dialog');
                })();
      fireEvent.click(
        within(scope).getByRole('button', { name: 'Live-Demo starten' }),
      );
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Studioübersicht',
        }),
      ).toBeVisible();
      expect(h.createSource).toHaveBeenCalledTimes(1);
      expect(screen.getByLabelText('Test-Adresse')).toHaveTextContent('/app');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    },
  );

  it('keeps the optional login and back/forward routes accessible', async () => {
    open();
    fireEvent.click(screen.getByRole('link', { name: 'Demo-Zugang' }));
    expect(
      await screen.findByRole('heading', { name: 'Demo-Zugang' }),
    ).toBeVisible();
    expect(screen.getByLabelText('Demo-E-Mail')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Test zurück' }));
    expect(
      await screen.findByRole('heading', { name: landingDe.title }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Test vorwärts' }));
    expect(
      await screen.findByRole('heading', { name: 'Demo-Zugang' }),
    ).toBeVisible();
  });

  it('offers resume but creates a fresh source when an active visitor chooses a new start', async () => {
    const h = open();
    fireEvent.click(
      within(screen.getByRole('banner')).getByRole('button', {
        name: 'Live-Demo starten',
      }),
    );
    await screen.findByRole('heading', { name: 'Studioübersicht' });
    await act(async () => {
      await h.sources[0]!.saveCustomer({
        displayName: 'Landing QA',
        email: null,
        notes: null,
        phone: null,
      });
    });
    fireEvent.click(screen.getByRole('link', { name: 'Zur Startseite' }));
    expect(
      screen.getByRole('link', { name: 'Demo fortsetzen' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Ein neuer Start verwirft/)).toBeVisible();
    fireEvent.click(
      within(screen.getByRole('banner')).getByRole('button', {
        name: 'Live-Demo starten',
      }),
    );
    await screen.findByRole('heading', { name: 'Studioübersicht' });
    expect(h.createSource).toHaveBeenCalledTimes(2);
    expect(h.sources[0]?.dispose).toHaveBeenCalledTimes(1);
    expect((await h.sources[1]!.load()).customers).toHaveLength(6);
    expect((await h.sources[1]!.load()).orders).toHaveLength(12);
  });

  it('returns to the landing page on exit and blocks stale workspace history', async () => {
    open();
    fireEvent.click(
      within(screen.getByRole('banner')).getByRole('button', {
        name: 'Live-Demo starten',
      }),
    );
    await screen.findByRole('heading', { name: 'Studioübersicht' });
    fireEvent.click(screen.getByRole('link', { name: 'Aufträge' }));
    await screen.findByRole('heading', { level: 1, name: 'Aufträge' });
    fireEvent.click(screen.getByRole('button', { name: 'Demo beenden' }));
    expect(
      await screen.findByRole('heading', { name: landingDe.title }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Test zurück' }));
    expect(
      await screen.findByRole('heading', { name: 'Demo-Zugang' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: 'Studioübersicht' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the landing page usable if source creation fails', () => {
    render(
      <MemoryRouter>
        <App
          createSource={() => {
            throw new Error('fixture failure');
          }}
        />
      </MemoryRouter>,
    );
    fireEvent.click(
      within(screen.getByRole('banner')).getByRole('button', {
        name: 'Live-Demo starten',
      }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      sessionDe.operationError,
    );
    expect(
      screen.getByRole('heading', { name: landingDe.title }),
    ).toBeVisible();
  });
});
