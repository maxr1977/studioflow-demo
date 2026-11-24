import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { StudioApplication as App } from './StudioApplication';
import { createDemoSnapshot } from '../data/fixtures';
import { createFixtureSource } from '../test/studio-source';
import type { StudioDataSource } from '../domain/types';
const testAsOf = '2035-07-15T10:00:00.000Z';
function open(path = '/app', source?: StudioDataSource) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/app/*"
          element={<App source={source ?? createFixtureSource()} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}
async function ready(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}
function nav(name: string) {
  return within(
    screen.getByRole('navigation', { name: 'Hauptnavigation' }),
  ).getByRole('link', { name });
}
function firstButton(name: string) {
  const button = screen.getAllByRole('button', { name })[0];
  if (!button) throw new Error('Button not found');
  return button;
}
describe('Frontend demonstration workflows', () => {
  it('shows calculated metrics, demo disclosure and navigable deadline counts', async () => {
    open();
    await ready('Studioübersicht');
    expect(
      within(screen.getByRole('article', { name: 'Alle Aufträge' })).getByText(
        '12',
      ),
    ).toBeVisible();
    expect(
      within(screen.getByRole('article', { name: 'In Bearbeitung' })).getByText(
        '4',
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Demoversion · Alle angezeigten Kunden und Aufträge sind fiktiv.',
      ),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole('link', { name: 'Überfällige Aufträge ansehen' }),
    );
    await ready('Aufträge');
    expect(screen.getByText('2 von 12 Aufträgen')).toBeVisible();
  });
  it('navigates between sections and retains search with status filtering', async () => {
    open();
    await ready('Studioübersicht');
    fireEvent.click(nav('Aufträge'));
    await ready('Aufträge');
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Aufträge durchsuchen' }),
      { target: { value: 'Demo-Kunde E' } },
    );
    expect(screen.getByText('2 von 12 Aufträgen')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /^In Bearbeitung/ }));
    expect(screen.getByText('2 von 12 Aufträgen')).toBeVisible();
    fireEvent.change(screen.getByRole('combobox', { name: 'Fristen' }), {
      target: { value: 'overdue' },
    });
    expect(screen.getByText('1 von 12 Aufträgen')).toBeVisible();
    expect(
      within(screen.getByRole('table')).getByRole('link', {
        name: 'Porträt-Finish',
      }),
    ).toBeVisible();
  });
  it('sorts table rows using the selected order', async () => {
    open('/app/orders');
    await ready('Aufträge');
    fireEvent.change(screen.getByRole('combobox', { name: 'Sortieren nach' }), {
      target: { value: 'priceDesc' },
    });
    const row = within(screen.getByRole('table')).getAllByRole('row')[1];
    if (!row) throw new Error('Row missing');
    expect(
      within(row).getByRole('link', { name: 'Shooting-Vorbereitung' }),
    ).toBeVisible();
  });
  it('shows and resets the empty search state', async () => {
    open('/app/orders');
    await ready('Aufträge');
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Aufträge durchsuchen' }),
      { target: { value: 'nicht vorhanden' } },
    );
    expect(
      screen.getByRole('heading', { name: 'Keine passenden Aufträge' }),
    ).toBeVisible();
    fireEvent.click(firstButton('Filter zurücksetzen'));
    expect(screen.getByText('12 von 12 Aufträgen')).toBeVisible();
  });
  it('opens customer details and the related orders', async () => {
    open('/app/customers');
    await ready('Kunden');
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Kunden durchsuchen' }),
      { target: { value: 'Demo-Kunde A' } },
    );
    expect(screen.getByText('1 von 6 Kunden')).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'Demo-Kunde A' }));
    await ready('Demo-Kunde A');
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(
      3,
    );
    fireEvent.click(
      within(screen.getByRole('table')).getByRole('link', {
        name: 'Porträt-Retusche',
      }),
    );
    await ready('Porträt-Retusche');
    expect(screen.getByText('149,00 €')).toBeVisible();
  });
  it('shows a customer search empty state', async () => {
    open('/app/customers?q=unbekannt');
    await ready('Kunden');
    expect(
      screen.getByRole('heading', { name: 'Keine passenden Kunden' }),
    ).toBeVisible();
  });
  it('opens mobile navigation, follows a link and closes the dialog', async () => {
    open();
    await ready('Studioübersicht');
    const menu = screen.getByRole('button', { name: 'Menü öffnen' });
    fireEvent.click(menu);
    const dialog = screen.getByRole('dialog', { name: 'Hauptnavigation' });
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(within(dialog).getByRole('link', { name: 'Kunden' }));
    await ready('Kunden');
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it('labels invalid fields, focuses the first error and cancels without adding data', async () => {
    open('/app/orders/new');
    await ready('Auftrag anlegen');
    fireEvent.click(
      screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Bitte prüfe die markierten Felder.',
    );
    expect(
      screen.getByRole('textbox', { name: /Titel des Auftrags/ }),
    ).toHaveFocus();
    fireEvent.click(screen.getByRole('link', { name: 'Abbrechen' }));
    await ready('Aufträge');
    expect(screen.getByText('12 von 12 Aufträgen')).toBeVisible();
  });
  it('creates a session-only order and recalculates the dashboard; reload remount resets data', async () => {
    const view = open('/app/orders/new?customer=customer-a');
    await ready('Auftrag anlegen');
    expect(screen.getByRole('combobox', { name: /Kunde/ })).toHaveValue(
      'customer-a',
    );
    fireEvent.change(
      screen.getByRole('textbox', { name: /Titel des Auftrags/ }),
      { target: { value: 'Test-Retusche (Demo)' } },
    );
    fireEvent.change(screen.getByRole('combobox', { name: /Leistung/ }), {
      target: { value: 'retouching' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Preis (EUR)' }), {
      target: { value: '0,29' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
    );
    await ready('Test-Retusche (Demo)');
    expect(screen.getByText('0,29 €')).toBeVisible();
    expect(screen.getByText(/für diese Sitzung hinzugefügt/)).toBeVisible();
    fireEvent.click(nav('Übersicht'));
    await ready('Studioübersicht');
    expect(
      within(screen.getByRole('article', { name: 'Alle Aufträge' })).getByText(
        '13',
      ),
    ).toBeVisible();
    view.unmount();
    open();
    await ready('Studioübersicht');
    expect(
      within(screen.getByRole('article', { name: 'Alle Aufträge' })).getByText(
        '12',
      ),
    ).toBeVisible();
  });
  it('edits a status in memory and keeps dashboard totals consistent', async () => {
    open('/app/orders/order-003/edit');
    await ready('Auftrag bearbeiten');
    fireEvent.change(screen.getByRole('combobox', { name: 'Status' }), {
      target: { value: 'in_progress' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
    );
    await ready('Studio-Porträt');
    fireEvent.click(nav('Übersicht'));
    await ready('Studioübersicht');
    expect(
      within(screen.getByRole('article', { name: 'In Bearbeitung' })).getByText(
        '5',
      ),
    ).toBeVisible();
  });
  it('validates fictional customer email and creates a customer with no related orders', async () => {
    open('/app/customers/new');
    await ready('Kunden anlegen');
    fireEvent.change(screen.getByRole('textbox', { name: /Anzeigename/ }), {
      target: { value: 'Demo-Kunde G' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Demo-E-Mail' }), {
      target: { value: 'invalid-email' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent('syntaktisch');
    fireEvent.change(screen.getByRole('textbox', { name: 'Demo-E-Mail' }), {
      target: { value: 'kunde-g@example.com' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'In Sitzung übernehmen' }),
    );
    await ready('Demo-Kunde G');
    expect(
      screen.getByRole('heading', {
        name: 'Für diesen Kunden gibt es noch keine Aufträge.',
      }),
    ).toBeVisible();
  });
  it('supports a genuinely empty dataset and guides order creation to customers first', async () => {
    open('/app', createFixtureSource('empty'));
    await ready('Studioübersicht');
    expect(
      screen.getByRole('heading', { name: 'Noch keine Aufträge' }),
    ).toBeVisible();
    fireEvent.click(nav('Kunden'));
    await ready('Kunden');
    expect(
      screen.getByRole('heading', { name: 'Dein erster Demo-Kontakt' }),
    ).toBeVisible();
  });
  it('shows loading and retries a recoverable data-source failure', async () => {
    let attempt = 0;
    const source: StudioDataSource = {
      load: () => {
        attempt++;
        return attempt === 1
          ? Promise.reject(new Error('test failure'))
          : Promise.resolve(createDemoSnapshot(testAsOf));
      },
    };
    open('/app', source);
    expect(screen.getByText('Demodaten werden geladen …')).toBeVisible();
    await screen.findByRole('heading', {
      name: 'Die Demodaten konnten nicht geladen werden.',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }));
    await ready('Studioübersicht');
  });
  it('announces offline mode while keeping local data available', async () => {
    open();
    await ready('Studioübersicht');
    fireEvent(window, new Event('offline'));
    expect(screen.getByText(/Du bist offline/)).toBeVisible();
    fireEvent(window, new Event('online'));
    await waitFor(() =>
      expect(screen.queryByText(/Du bist offline/)).not.toBeInTheDocument(),
    );
  });
  it.each(['/app/missing', '/app/orders/missing', '/app/customers/missing'])(
    'recovers from unknown route %s',
    async (path) => {
      open(path);
      await screen.findByRole('heading', { level: 1 });
      expect(
        screen
          .getAllByRole('link')
          .some((link) => link.getAttribute('href') === '/app'),
      ).toBe(true);
    },
  );
});
