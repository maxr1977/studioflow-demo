import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CreateCustomerLink, CreateOrderLink, MissingRecord } from './ui';

describe('Reused component navigation', () => {
  it('keeps creation links inside the new app namespace and encodes customer IDs', () => {
    render(
      <MemoryRouter>
        <CreateOrderLink customerId="customer A&B" />
        <CreateCustomerLink />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Neuer Auftrag' })).toHaveAttribute(
      'href',
      '/app/orders/new?customer=customer%20A%26B',
    );
    expect(screen.getByRole('link', { name: 'Neuer Kunde' })).toHaveAttribute(
      'href',
      '/app/customers/new',
    );
  });
  it('provides a recovery link for a missing record', () => {
    render(
      <MemoryRouter>
        <MissingRecord
          title="Datensatz fehlt"
          body="Bitte zur Übersicht zurückkehren."
          to="/app/orders"
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Zurück' })).toHaveAttribute(
      'href',
      '/app/orders',
    );
  });
});
