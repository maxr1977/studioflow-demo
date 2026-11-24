import { StrictMode } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { StudioApplication } from './StudioApplication';
import { createDemoSource } from '../data/demo-source';
import { DemoError } from '../domain/DemoError';
import type { Order, StudioDataSource, StudioSnapshot } from '../domain/types';

const makeSource = () =>
  createDemoSource({ clock: () => new Date('2035-07-15T10:00:00.000Z') });
const ready = (name: string) =>
  screen.findByRole('heading', { level: 1, name });
function open(path: string, source: StudioDataSource = makeSource()) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/*" element={<StudioApplication source={source} />} />
      </Routes>
    </MemoryRouter>,
  );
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
function save() {
  fireEvent.click(
    screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
  );
}
function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}

describe('Interactive customer and order workflows', () => {
  it('creates, edits, filters and deletes a customer, restoring focus after cancellation', async () => {
    const source = makeSource();
    open('/app/customers/new', source);
    await ready('Kunden anlegen');
    field(/Anzeigename/, 'Demo QA Kunde');
    field('Demo-E-Mail', 'qa@example.com');
    field('Notizen', 'Fiktive Notiz');
    save();
    await ready('Demo QA Kunde');
    fireEvent.click(screen.getByRole('link', { name: 'Bearbeiten' }));
    await ready('Kunden bearbeiten');
    expect(screen.getByRole('textbox', { name: 'Notizen' })).toHaveValue(
      'Fiktive Notiz',
    );
    field(/Anzeigename/, 'Zora QA Demo');
    save();
    await ready('Zora QA Demo');
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Kunden sortieren' }),
      { target: { value: 'nameDesc' } },
    );
    fireEvent.change(screen.getByRole('combobox', { name: 'Kunden filtern' }), {
      target: { value: 'none' },
    });
    expect(screen.getByText('1 von 7 Kunden')).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'Zora QA Demo' }));
    await ready('Zora QA Demo');
    const trigger = screen.getByRole('button', { name: 'Löschen' });
    fireEvent.click(trigger);
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Abbrechen',
      }),
    );
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Löschen',
      }),
    );
    await ready('Kunden');
    expect(screen.getByText('6 von 6 Kunden')).toBeVisible();
    expect(
      (await source.load()).customers.some(
        (item) => item.displayName === 'Zora QA Demo',
      ),
    ).toBe(false);
  });

  it('updates order status, customer relationships, search and dashboard through the UI', async () => {
    const source = makeSource();
    open('/app/orders/new?customer=customer-a', source);
    await ready('Auftrag anlegen');
    field(/Titel des Auftrags/, 'QA Porträt');
    fireEvent.change(screen.getByRole('combobox', { name: /Leistung/ }), {
      target: { value: 'portrait' },
    });
    field('Preis (EUR)', '129,90');
    field('Beschreibung', 'Fiktive Beschreibung');
    save();
    await ready('QA Porträt');
    expect(screen.getByText('129,90 €')).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'Bearbeiten' }));
    await ready('Auftrag bearbeiten');
    const statuses = screen.getByRole('combobox', { name: 'Status' });
    expect(
      within(statuses).queryByRole('option', { name: 'Abgeschlossen' }),
    ).not.toBeInTheDocument();
    fireEvent.change(statuses, { target: { value: 'in_progress' } });
    save();
    await ready('QA Porträt');
    fireEvent.click(screen.getByRole('link', { name: 'Demo-Kunde A' }));
    await ready('Demo-Kunde A');
    expect(screen.getAllByText('3 Aufträge')[0]).toBeVisible();
    fireEvent.click(nav('Übersicht'));
    await ready('Studioübersicht');
    expect(
      within(screen.getByRole('article', { name: 'Alle Aufträge' })).getByText(
        '13',
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole('article', { name: 'In Bearbeitung' })).getByText(
        '5',
      ),
    ).toBeVisible();
    fireEvent.click(nav('Aufträge'));
    await ready('Aufträge');
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Aufträge durchsuchen' }),
      { target: { value: 'QA Porträt' } },
    );
    expect(screen.getByText('1 von 13 Aufträgen')).toBeVisible();
    fireEvent.click(
      within(screen.getByRole('table')).getByRole('link', {
        name: 'QA Porträt',
      }),
    );
    await ready('QA Porträt');
    fireEvent.click(screen.getByRole('button', { name: 'Löschen' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Löschen',
      }),
    );
    await ready('Aufträge');
    expect(screen.getByText('12 von 12 Aufträgen')).toBeVisible();
    expect(
      (await source.load()).orders.some(
        (order) => order.title === 'QA Porträt',
      ),
    ).toBe(false);
  });

  it('blocks customer deletion with orders and keeps the record visible', async () => {
    open('/app/customers/customer-a');
    await ready('Demo-Kunde A');
    fireEvent.click(screen.getByRole('button', { name: 'Löschen' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Löschen',
      }),
    );
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Dieser Kunde hat noch Aufträge',
      ),
    );
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Abbrechen',
      }),
    );
    expect(screen.getByRole('button', { name: 'Löschen' })).toHaveFocus();
    expect(await ready('Demo-Kunde A')).toBeVisible();
  });

  it('preserves unrelated fields on source validation errors and focuses field links', async () => {
    const base = makeSource();
    const failing: StudioDataSource = {
      ...base,
      saveOrder: () =>
        Promise.reject(
          new DemoError('VALIDATION_ERROR', {
            title: 'Bitte einen anderen Demotitel eingeben.',
          }),
        ),
    };
    open('/app/orders/new?customer=customer-a', failing);
    await ready('Auftrag anlegen');
    field(/Titel des Auftrags/, 'QA Validierung');
    field('Beschreibung', 'Nicht verwerfen');
    field('Preis (EUR)', '0,29');
    fireEvent.change(screen.getByRole('combobox', { name: /Leistung/ }), {
      target: { value: 'retouching' },
    });
    save();
    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: /Titel des Auftrags/ }),
      ).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(screen.getByRole('textbox', { name: 'Beschreibung' })).toHaveValue(
      'Nicht verwerfen',
    );
    expect(screen.getByRole('textbox', { name: 'Preis (EUR)' })).toHaveValue(
      '0,29',
    );
    fireEvent.click(
      screen.getByRole('link', {
        name: 'Bitte einen anderen Demotitel eingeben.',
      }),
    );
    expect(
      screen.getByRole('textbox', { name: /Titel des Auftrags/ }),
    ).toHaveFocus();
    expect(await ready('Auftrag anlegen')).toBeVisible();
  });

  it('preserves a customer phone when editing the existing fields', async () => {
    const source = makeSource();
    const customer = await source.saveCustomer({
      displayName: 'Phone Demo',
      email: null,
      phone: '030 000000',
      notes: null,
    });
    open('/app/customers/' + customer.id + '/edit', source);
    await ready('Kunden bearbeiten');
    field('Notizen', 'Nur eine Notiz');
    save();
    await ready('Phone Demo');
    expect((await source.getCustomer(customer.id)).phone).toBe('030 000000');
  });

  it.each(['/app/orders/missing/edit', '/app/customers/missing/edit'])(
    'handles unknown edit route %s without creation',
    async (path) => {
      const source = makeSource();
      open(path, source);
      await screen.findByRole('heading', { level: 1 });
      expect(
        screen.queryByRole('button', { name: 'In Sitzung übernehmen' }),
      ).not.toBeInTheDocument();
      expect((await source.load()).orders).toHaveLength(12);
    },
  );
});

describe('React data source lifetime and asynchronous safety', () => {
  it('does not navigate away when a pending delete finishes after leaving the detail', async () => {
    const base = makeSource();
    const gate = deferred<void>();
    const delayed: StudioDataSource = {
      ...base,
      deleteOrder: (id) => gate.promise.then(() => base.deleteOrder(id)),
    };
    open('/app/orders/order-001', delayed);
    await ready('Porträt-Retusche');
    fireEvent.click(screen.getByRole('button', { name: 'Löschen' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Löschen',
      }),
    );
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    await act(async () => {
      gate.resolve();
      await gate.promise;
    });
    expect(await ready('Kunden')).toBeVisible();
    await waitFor(async () =>
      expect((await base.load()).orders).toHaveLength(11),
    );
  });
  it('owns one live source in StrictMode and does not recreate it during navigation', async () => {
    const instances: ReturnType<typeof makeSource>[] = [];
    const factory = vi.fn(() => {
      const data = makeSource();
      vi.spyOn(data, 'dispose');
      instances.push(data);
      return data;
    });
    const view = render(
      <StrictMode>
        <MemoryRouter initialEntries={['/app']}>
          <App createSource={factory} />
        </MemoryRouter>
      </StrictMode>,
    );
    await screen.findByRole('heading', { name: 'Demo-Zugang', level: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'Live-Demo starten' }));
    await ready('Studioübersicht');
    const count = factory.mock.calls.length;
    expect(
      instances.filter(
        (data) => vi.mocked(data.dispose).mock.calls.length === 0,
      ),
    ).toHaveLength(1);
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    fireEvent.click(nav('Aufträge'));
    await ready('Aufträge');
    expect(factory).toHaveBeenCalledTimes(count);
    view.unmount();
    for (const data of instances) expect(data.dispose).toHaveBeenCalledTimes(1);
  });

  it('ignores a late load from a replaced source', async () => {
    const pending = deferred<StudioSnapshot>();
    const old: StudioDataSource = { load: () => pending.promise };
    const fresh = makeSource();
    const tree = (source: StudioDataSource) => (
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route
            path="/app/*"
            element={<StudioApplication source={source} />}
          />
        </Routes>
      </MemoryRouter>
    );
    const view = render(tree(old));
    view.rerender(tree(fresh));
    await ready('Studioübersicht');
    await act(async () => {
      pending.resolve({
        asOf: '2035-07-15T10:00:00.000Z',
        orders: [],
        customers: [],
      });
      await pending.promise;
    });
    expect(
      within(screen.getByRole('article', { name: 'Alle Aufträge' })).getByText(
        '12',
      ),
    ).toBeVisible();
  });

  it('prevents duplicate submits and late navigation after leaving a pending form', async () => {
    const base = makeSource();
    const gate = deferred<void>();
    let writes = 0;
    const delayed: StudioDataSource = {
      ...base,
      saveOrder: (value, id) => {
        writes++;
        return gate.promise.then(() => base.saveOrder(value, id));
      },
    };
    open('/app/orders/new?customer=customer-a', delayed);
    await ready('Auftrag anlegen');
    field(/Titel des Auftrags/, 'Pending Demo');
    fireEvent.change(screen.getByRole('combobox', { name: /Leistung/ }), {
      target: { value: 'portrait' },
    });
    save();
    fireEvent.submit(
      screen
        .getByRole('textbox', { name: /Titel des Auftrags/ })
        .closest('form')!,
    );
    expect(writes).toBe(1);
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    await act(async () => {
      gate.resolve();
      await gate.promise;
    });
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Kunden', level: 1 }),
      ).toBeVisible(),
    );
    fireEvent.click(nav('Übersicht'));
    await ready('Studioübersicht');
    await waitFor(() =>
      expect(
        within(
          screen.getByRole('article', { name: 'Alle Aufträge' }),
        ).getByText('13'),
      ).toBeVisible(),
    );
  });

  it('ignores a pending save result after switching source', async () => {
    const old = makeSource();
    const fresh = makeSource();
    const pending = deferred<Order>();
    const delayed: StudioDataSource = {
      ...old,
      saveOrder: () => pending.promise,
    };
    const tree = (source: StudioDataSource) => (
      <MemoryRouter initialEntries={['/app/orders/new?customer=customer-a']}>
        <Routes>
          <Route
            path="/app/*"
            element={<StudioApplication source={source} />}
          />
        </Routes>
      </MemoryRouter>
    );
    const view = render(tree(delayed));
    await ready('Auftrag anlegen');
    field(/Titel des Auftrags/, 'Stale Demo');
    fireEvent.change(screen.getByRole('combobox', { name: /Leistung/ }), {
      target: { value: 'portrait' },
    });
    save();
    view.rerender(tree(fresh));
    await ready('Auftrag anlegen');
    await act(async () => {
      pending.resolve((await old.load()).orders[0]!);
      await pending.promise;
    });
    expect(await ready('Auftrag anlegen')).toBeVisible();
    expect((await fresh.load()).orders).toHaveLength(12);
  });
});
