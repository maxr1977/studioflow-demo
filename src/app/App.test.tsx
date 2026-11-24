import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HashRouter, MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { demoCredentials } from '../content/session-de';

async function enterRequestedDemo() {
  await screen.findByRole('heading', { name: 'Demo-Zugang', level: 1 });
  fireEvent.change(screen.getByLabelText('Demo-E-Mail'), {
    target: { value: demoCredentials.email },
  });
  fireEvent.change(screen.getByLabelText('Demo-Passwort'), {
    target: { value: demoCredentials.password },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Demo starten' }));
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('Phase 1 application routing', () => {
  it('navigates between the foundation and the reserved workspace', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Mehr Überblick. Mehr Zeit für Fotografie.',
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Demo-Zugang' }));
    await enterRequestedDemo();
    await screen.findByRole('heading', { level: 1, name: 'Studioübersicht' });
    await user.click(screen.getByRole('link', { name: 'Aufträge' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aufträge' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
    await user.click(screen.getByRole('link', { name: 'Zur Startseite' }));
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Mehr Überblick. Mehr Zeit für Fotografie.',
      }),
    ).toBeInTheDocument();
  });

  it.each([
    ['/login', 'Demo-Zugang'],
    ['/app', 'Studioübersicht'],
    ['/app/orders/new', 'Auftrag anlegen'],
    ['/app/orders/order-001', 'Porträt-Retusche'],
    ['/app/orders/order-001/edit', 'Auftrag bearbeiten'],
    ['/app/customers', 'Kunden'],
    ['/app/customers/new', 'Kunden anlegen'],
    ['/app/customers/customer-a', 'Demo-Kunde A'],
    ['/app/customers/customer-a/edit', 'Kunden bearbeiten'],
  ])('resolves the reserved route %s', async (path, heading) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    );
    if (path.startsWith('/app')) await enterRequestedDemo();
    expect(
      await screen.findByRole('heading', { name: heading, level: 1 }),
    ).toBeInTheDocument();
    if (path === '/login') {
      expect(screen.getByLabelText('Demo-E-Mail')).toBeInTheDocument();
      expect(screen.getByLabelText('Demo-Passwort')).toBeInTheDocument();
    }
  });

  it('recovers from an unknown URL', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/missing']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'Diese Seite gibt es nicht.' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Zur Startseite' }));
    expect(
      screen.getByRole('heading', {
        name: 'Mehr Überblick. Mehr Zeit für Fotografie.',
      }),
    ).toBeInTheDocument();
  });

  it('opens a hash deep link from a static hosting subpath with query parameters', async () => {
    window.history.replaceState(
      null,
      '',
      '/portfolio/studioflow-demo/#/app/orders?status=review',
    );
    render(
      <HashRouter>
        <App />
      </HashRouter>,
    );
    await enterRequestedDemo();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aufträge' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/portfolio/studioflow-demo/');
    expect(window.location.hash).toBe('#/app/orders?status=review');
  });
});
