import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  HashRouter,
  MemoryRouter,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createDemoSource } from '../data/demo-source';
import { demoCredentials, sessionDe } from '../content/session-de';
import { demoReturnPath } from './demo-routing';
import type { StudioDataSource, StudioSnapshot } from '../domain/types';

const clock = () => new Date('2035-07-15T10:00:00.000Z');
function factoryHarness() {
  const instances: ReturnType<typeof createDemoSource>[] = [];
  const factory = vi.fn(() => {
    const source = createDemoSource({ clock });
    vi.spyOn(source, 'dispose');
    instances.push(source);
    return source;
  });
  return { factory, instances };
}
function LocationProbe() {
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
function open(
  path = '/login',
  factory: () => StudioDataSource = createDemoSource,
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LocationProbe />
      <App createSource={factory} />
    </MemoryRouter>,
  );
}
const ready = (name: string) =>
  screen.findByRole('heading', { level: 1, name });
async function enter() {
  fireEvent.click(
    (await screen.findAllByRole('button', { name: 'Live-Demo starten' }))[0]!,
  );
  await ready('Studioübersicht');
}
function nav(name: string) {
  return within(
    screen.getByRole('navigation', { name: 'Hauptnavigation' }),
  ).getByRole('link', { name });
}
function field(name: string | RegExp, value: string) {
  fireEvent.change(screen.getByRole('textbox', { name }), {
    target: { value },
  });
}
async function createCustomer(name = 'Session QA Kunde') {
  fireEvent.click(nav('Kunden'));
  await ready('Kunden');
  fireEvent.click(screen.getByRole('link', { name: 'Neuer Kunde' }));
  await ready('Kunden anlegen');
  field(/Anzeigename/, name);
  field('Demo-E-Mail', 'session@example.com');
  fireEvent.click(
    screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
  );
  await ready(name);
}
function confirmReset() {
  fireEvent.click(screen.getByRole('button', { name: 'Demo zurücksetzen' }));
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Jetzt zurücksetzen',
    }),
  );
}
function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}

afterEach(() => window.history.replaceState(null, '', '/'));

describe('Demo access and UX route boundary', () => {
  it.each([
    '/app',
    '/app/orders?status=review',
    '/app/customers/customer-a/edit',
  ])('redirects inactive route %s without creating a source', async (path) => {
    const h = factoryHarness();
    open(path, h.factory);
    await ready('Demo-Zugang');
    expect(screen.getByLabelText('Test-Adresse').textContent).toBe(
      '/login?next=' + encodeURIComponent(path),
    );
    expect(h.factory).not.toHaveBeenCalled();
  });
  it('starts instantly from the public page without entering credentials', async () => {
    const h = factoryHarness();
    open('/', h.factory);
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Live-Demo starten' })[0]!,
    );
    await ready('Studioübersicht');
    expect(h.factory).toHaveBeenCalledTimes(1);
  });
  it('validates the fictional form, toggles password visibility and resumes a deep link', async () => {
    const h = factoryHarness();
    open('/app/orders?status=review', h.factory);
    await ready('Demo-Zugang');
    fireEvent.click(screen.getByRole('button', { name: 'Demo starten' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      sessionDe.requiredEmail,
    );
    expect(screen.getByLabelText('Demo-E-Mail')).toHaveFocus();
    field('Demo-E-Mail', 'wrong@example.com');
    fireEvent.change(screen.getByLabelText('Demo-Passwort'), {
      target: { value: 'wrong' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Demo starten' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      sessionDe.wrongPassword,
    );
    expect(h.factory).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Passwort anzeigen' }));
    expect(screen.getByLabelText('Demo-Passwort')).toHaveAttribute(
      'type',
      'text',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Passwort verbergen' }));
    expect(screen.getByLabelText('Demo-Passwort')).toHaveAttribute(
      'type',
      'password',
    );
    field('Demo-E-Mail', demoCredentials.email);
    fireEvent.change(screen.getByLabelText('Demo-Passwort'), {
      target: { value: demoCredentials.password },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Demo starten' }));
    await ready('Aufträge');
    expect(screen.getByText('2 von 12 Aufträgen')).toBeVisible();
    expect(h.factory).toHaveBeenCalledTimes(1);
  });
  it.each([
    'https://example.com/app',
    '//example.com/app',
    '/account',
    '/app/../../outside',
    '/app#bad',
  ])('does not use unsafe return path %s', (path) => {
    expect(demoReturnPath(path)).toBe('/app');
  });
  it('keeps a stable session when navigating to the public page and resuming', async () => {
    const h = factoryHarness();
    const view = open('/login', h.factory);
    await enter();
    await createCustomer();
    fireEvent.click(screen.getByRole('link', { name: 'Zur Startseite' }));
    await ready('Mehr Überblick. Mehr Zeit für Fotografie.');
    fireEvent.click(screen.getByRole('link', { name: 'Demo fortsetzen' }));
    await ready('Studioübersicht');
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    expect(screen.getByText('7 von 7 Kunden')).toBeVisible();
    expect(h.factory).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(h.instances[0]?.dispose).toHaveBeenCalledTimes(1);
  }, 10_000);
  it('ends the session on a full App remount and disposes the old source', async () => {
    const h = factoryHarness();
    const view = open('/login', h.factory);
    await enter();
    view.unmount();
    expect(h.instances[0]?.dispose).toHaveBeenCalledTimes(1);
    open('/app/orders', h.factory);
    await ready('Demo-Zugang');
    expect(h.factory).toHaveBeenCalledTimes(1);
  });
});

describe('Reset and exit', () => {
  it('cancels Reset with focus restoration and restores all data on confirmation', async () => {
    const h = factoryHarness();
    open('/login', h.factory);
    await enter();
    await createCustomer();
    fireEvent.click(screen.getAllByRole('link', { name: 'Neuer Auftrag' })[0]!);
    await ready('Auftrag anlegen');
    field(/Titel des Auftrags/, 'Session QA Auftrag');
    fireEvent.change(screen.getByRole('combobox', { name: /Leistung/ }), {
      target: { value: 'portrait' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
    );
    await ready('Session QA Auftrag');
    fireEvent.click(nav('Aufträge'));
    await ready('Aufträge');
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Aufträge durchsuchen' }),
      { target: { value: 'Session QA' } },
    );
    const reset = screen.getByRole('button', { name: 'Demo zurücksetzen' });
    fireEvent.click(reset);
    const modal = screen.getByRole('dialog');
    fireEvent.keyDown(modal, { key: 'Tab', shiftKey: true });
    expect(
      within(modal).getByRole('button', { name: 'Jetzt zurücksetzen' }),
    ).toHaveFocus();
    fireEvent.keyDown(modal, { key: 'Tab' });
    expect(
      within(modal).getByRole('button', { name: 'Abbrechen' }),
    ).toHaveFocus();
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Abbrechen',
      }),
    );
    expect(reset).toHaveFocus();
    expect(screen.getByText('1 von 13 Aufträgen')).toBeVisible();
    confirmReset();
    await ready('Studioübersicht');
    expect(screen.getByLabelText('Test-Adresse')).toHaveTextContent('/app');
    expect(screen.getByText(sessionDe.resetSuccess)).toBeVisible();
    expect(h.factory).toHaveBeenCalledTimes(2);
    expect(h.instances[0]?.dispose).toHaveBeenCalledTimes(1);
    const old = h.instances[0]!;
    const fresh = h.instances[1]!;
    await expect(old.load()).rejects.toMatchObject({ code: 'DISPOSED' });
    expect((await fresh.load()).customers).toHaveLength(6);
    expect((await fresh.load()).orders).toHaveLength(12);
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    expect(
      screen.queryByRole('link', { name: 'Session QA Kunde' }),
    ).not.toBeInTheDocument();
    const created = await fresh.saveCustomer({
      displayName: 'ID Demo',
      email: null,
      notes: null,
      phone: null,
    });
    expect(created.id).toBe('session-0-customer-1');
  });
  it('clears unsaved form values and validation alerts when Reset remounts the workspace', async () => {
    open();
    await enter();
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    fireEvent.click(screen.getByRole('link', { name: 'Neuer Kunde' }));
    await ready('Kunden anlegen');
    field(/Anzeigename/, 'Unsaved QA');
    field('Demo-E-Mail', 'bad');
    fireEvent.click(
      screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
    );
    expect(screen.getByRole('alert')).toBeVisible();
    confirmReset();
    await ready('Studioübersicht');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    fireEvent.click(screen.getByRole('link', { name: 'Neuer Kunde' }));
    await ready('Kunden anlegen');
    expect(screen.getByRole('textbox', { name: /Anzeigename/ })).toHaveValue(
      '',
    );
  });
  it('exits an unchanged session immediately and does not restore it with back navigation', async () => {
    const h = factoryHarness();
    open('/login', h.factory);
    await enter();
    fireEvent.click(nav('Aufträge'));
    await ready('Aufträge');
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    fireEvent.click(screen.getByRole('button', { name: 'Demo beenden' }));
    await ready('Mehr Überblick. Mehr Zeit für Fotografie.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(h.instances[0]?.dispose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Test zurück' }));
    await ready('Demo-Zugang');
    await waitFor(() =>
      expect(
        screen.getByLabelText('Test-Adresse').textContent?.startsWith('/login'),
      ).toBe(true),
    );
    expect(
      screen.queryByRole('heading', { name: 'Aufträge' }),
    ).not.toBeInTheDocument();
  });
  it('warns before exiting changed data, supports cancel and starts clean after exit', async () => {
    const h = factoryHarness();
    open('/login', h.factory);
    await enter();
    await createCustomer();
    const exit = screen.getByRole('button', { name: 'Demo beenden' });
    fireEvent.click(exit);
    expect(screen.getByRole('dialog')).toHaveTextContent(sessionDe.exitBody);
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Abbrechen',
      }),
    );
    expect(exit).toHaveFocus();
    expect(await ready('Session QA Kunde')).toBeVisible();
    fireEvent.click(exit);
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Jetzt beenden',
      }),
    );
    await ready('Mehr Überblick. Mehr Zeit für Fotografie.');
    expect(h.instances[0]?.dispose).toHaveBeenCalledTimes(1);
    await enter();
    expect((await h.instances[1]!.load()).customers).toHaveLength(6);
  });
  it('warns about unsaved fields even before the first successful mutation', async () => {
    open();
    await enter();
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    fireEvent.click(screen.getByRole('link', { name: 'Neuer Kunde' }));
    await ready('Kunden anlegen');
    field(/Anzeigename/, 'Ungespeichert');
    fireEvent.click(screen.getByRole('button', { name: 'Demo beenden' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(sessionDe.exitBody);
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Abbrechen',
      }),
    );
    expect(screen.getByRole('textbox', { name: /Anzeigename/ })).toHaveValue(
      'Ungespeichert',
    );
  });
  it('rebases the session clock when resetting to a newly created source', async () => {
    let now = new Date('2030-01-01T12:00:00.000Z');
    const instances: ReturnType<typeof createDemoSource>[] = [];
    const factory = () => {
      const s = createDemoSource({ clock: () => now });
      instances.push(s);
      return s;
    };
    open('/login', factory);
    await enter();
    now = new Date('2040-06-10T12:00:00.000Z');
    confirmReset();
    await ready('Studioübersicht');
    expect(instances[1]?.sessionStartedAt).toBe(now.toISOString());
    expect((await instances[1]!.load()).summary?.overdueCount).toBe(2);
  });
});

describe('Pending operations and independent roots', () => {
  it('ignores a stale load that resolves after Reset', async () => {
    const load = deferred<StudioSnapshot>();
    const old = { load: () => load.promise, dispose: vi.fn() };
    const fresh = createDemoSource({ clock });
    let count = 0;
    open('/login', () => (++count === 1 ? old : fresh));
    await ready('Demo-Zugang');
    fireEvent.click(screen.getByRole('button', { name: 'Live-Demo starten' }));
    await screen.findByRole('button', { name: 'Demo zurücksetzen' });
    confirmReset();
    await ready('Studioübersicht');
    await act(async () => {
      load.resolve({ asOf: clock().toISOString(), customers: [], orders: [] });
      await load.promise;
    });
    expect(
      within(screen.getByRole('article', { name: 'Alle Aufträge' })).getByText(
        '12',
      ),
    ).toBeVisible();
    expect(old.dispose).toHaveBeenCalledTimes(1);
  });
  it.each(['reset', 'exit'] as const)(
    'rejects pending writes from the old session after %s',
    async (action) => {
      const gate = deferred<void>();
      const old = createDemoSource({ clock });
      const dispose = vi.spyOn(old, 'dispose');
      const fresh = createDemoSource({ clock });
      let count = 0;
      const delayed: StudioDataSource = {
        ...old,
        saveCustomer: (value) =>
          gate.promise.then(() => old.saveCustomer(value)),
      };
      open('/login', () => (++count === 1 ? delayed : fresh));
      await enter();
      fireEvent.click(nav('Kunden'));
      await ready('Kunden');
      fireEvent.click(screen.getByRole('link', { name: 'Neuer Kunde' }));
      await ready('Kunden anlegen');
      field(/Anzeigename/, 'Late QA');
      fireEvent.click(
        screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
      );
      if (action === 'reset') confirmReset();
      else {
        fireEvent.click(screen.getByRole('button', { name: 'Demo beenden' }));
        fireEvent.click(
          within(screen.getByRole('dialog')).getByRole('button', {
            name: 'Jetzt beenden',
          }),
        );
        await ready('Mehr Überblick. Mehr Zeit für Fotografie.');
        await enter();
      }
      await ready('Studioübersicht');
      await act(async () => {
        gate.resolve();
        await gate.promise;
      });
      expect(dispose).toHaveBeenCalledTimes(1);
      expect((await fresh.load()).customers).toHaveLength(6);
      expect(await ready('Studioübersicht')).toBeVisible();
    },
  );
  it('keeps independently mounted App sessions separate', async () => {
    const a = factoryHarness(),
      b = factoryHarness();
    const first = render(
      <MemoryRouter initialEntries={['/login']}>
        <App createSource={a.factory} />
      </MemoryRouter>,
    );
    const second = render(
      <MemoryRouter initialEntries={['/login']}>
        <App createSource={b.factory} />
      </MemoryRouter>,
    );
    fireEvent.click(
      within(first.container).getByRole('button', {
        name: 'Live-Demo starten',
      }),
    );
    await within(first.container).findByRole('heading', {
      name: 'Studioübersicht',
    });
    expect(b.factory).not.toHaveBeenCalled();
    await a.instances[0]!.saveCustomer({
      displayName: 'Tab A Demo',
      email: null,
      notes: null,
      phone: null,
    });
    fireEvent.click(
      within(second.container).getByRole('button', {
        name: 'Live-Demo starten',
      }),
    );
    await within(second.container).findByRole('heading', {
      name: 'Studioübersicht',
    });
    expect((await a.instances[0]!.load()).customers).toHaveLength(7);
    expect((await b.instances[0]!.load()).customers).toHaveLength(6);
  });
  it('ends a hash deep-link session on remount without losing static hosting support', async () => {
    window.history.replaceState(
      null,
      '',
      '/portfolio/demo/#/app/orders?status=review',
    );
    const h = factoryHarness();
    const first = render(
      <HashRouter>
        <App createSource={h.factory} />
      </HashRouter>,
    );
    await enter();
    first.unmount();
    render(
      <HashRouter>
        <App createSource={h.factory} />
      </HashRouter>,
    );
    await ready('Demo-Zugang');
    expect(window.location.pathname).toBe('/portfolio/demo/');
    expect(window.location.hash.startsWith('#/login')).toBe(true);
  });
});
