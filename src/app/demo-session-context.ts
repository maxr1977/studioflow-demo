import { createContext, useContext } from 'react';
import type { StudioDataSource } from '../domain/types';

export interface DemoSession {
  id: number;
  source: StudioDataSource;
  notice: string;
}
export interface DemoSessionStore {
  session: DemoSession | null;
  start(this: void): void;
  reset(this: void): void;
  exit(this: void): void;
  hasChanges(this: void): boolean;
  markChanged(this: void, source: StudioDataSource): void;
  trackPending(this: void, source: StudioDataSource): () => void;
  reportForm(
    this: void,
    source: StudioDataSource | undefined,
    key: symbol,
    dirty: boolean,
  ): void;
}
export const DemoSessionContext = createContext<DemoSessionStore | null>(null);
export function useOptionalDemoSession() {
  return useContext(DemoSessionContext);
}
export function useDemoSession() {
  const value = useOptionalDemoSession();
  if (!value) throw new Error('DemoSessionProvider is missing.');
  return value;
}
