import { DemoError } from './DemoError';
import { dateInputValue } from './format';

export type DemoClock = () => Date;
export const systemClock: DemoClock = () => new Date();

export function readClock(clock: DemoClock): string {
  const now = clock();
  if (!(now instanceof Date) || !Number.isFinite(now.getTime()))
    throw new DemoError('INVALID_CLOCK');
  return now.toISOString();
}

// Arithmetic is on a Berlin calendar date, not on 24-hour intervals across DST.
export function offsetBerlinDate(instant: string, days: number): string {
  const date = new Date(`${dateInputValue(instant)}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
