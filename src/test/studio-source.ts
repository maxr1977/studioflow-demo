import { createDemoSource } from '../data/demo-source';
import type { StudioDataSource } from '../domain/types';

export function createFixtureSource(mode?: string): StudioDataSource {
  if (mode === 'empty')
    return {
      mode: 'memory',
      load: () =>
        Promise.resolve({
          asOf: '2035-07-15T10:00:00.000Z',
          customers: [],
          orders: [],
        }),
    };
  return createDemoSource({
    clock: () => new Date('2035-07-15T10:00:00.000Z'),
  });
}
