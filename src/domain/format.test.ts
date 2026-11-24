import { describe, expect, it } from 'vitest';
import {
  dateInputValue,
  deadlineFromDate,
  formatDate,
  formatMoney,
} from './format';

// Reused from StudioFlow domain.test.ts; independent of fixtures and API code.
describe('Berlin date-only deadlines', () => {
  it.each([
    ['2026-01-15', '2026-01-15T22:59:59.999Z'],
    ['2026-07-15', '2026-07-15T21:59:59.999Z'],
    ['2026-03-29', '2026-03-29T21:59:59.999Z'],
    ['2026-10-25', '2026-10-25T22:59:59.999Z'],
  ])('keeps %s on its selected calendar date', (date, iso) => {
    expect(deadlineFromDate(date)).toBe(iso);
    expect(dateInputValue(iso)).toBe(date);
  });
  it('rejects impossible dates instead of rolling into another month', () => {
    expect(deadlineFromDate('2026-02-30')).toBeNull();
    expect(deadlineFromDate('')).toBeNull();
  });
  it('displays a UTC instant on the correct calendar day in Berlin', () => {
    expect(formatDate('2032-07-01T22:30:00.000Z')).toBe('02.07.2032');
  });
  it('formats integer cents as German EUR amounts', () => {
    expect(formatMoney(14900).replace(/\s/g, ' ')).toBe('149,00 €');
    expect(formatMoney(0).replace(/\s/g, ' ')).toBe('0,00 €');
  });
});
