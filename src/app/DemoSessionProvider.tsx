import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createDemoSource } from '../data/demo-source';
import { sessionDe } from '../content/session-de';
import type { StudioDataSource } from '../domain/types';
import { DemoSessionContext, type DemoSession } from './demo-session-context';

export function DemoSessionProvider({
  children,
  createSource = createDemoSource,
}: {
  children: ReactNode;
  createSource?: () => StudioDataSource;
}) {
  const [session, setSession] = useState<DemoSession | null>(null);
  const active = useRef<DemoSession | null>(null);
  const sequence = useRef(0);
  const changed = useRef(false);
  const forms = useRef(new Set<symbol>());
  const pending = useRef(new Set<symbol>());

  const replace = useCallback(
    (notice: string) => {
      // Acquire before disposing: a construction error leaves the old session usable.
      const next = { id: ++sequence.current, source: createSource(), notice };
      const previous = active.current;
      active.current = next;
      previous?.source.dispose?.();
      changed.current = false;
      forms.current.clear();
      pending.current.clear();
      setSession(next);
    },
    [createSource],
  );
  const start = useCallback(() => replace(''), [replace]);
  const reset = useCallback(() => {
    if (active.current) replace(sessionDe.resetSuccess);
  }, [replace]);
  const exit = useCallback(() => {
    const previous = active.current;
    active.current = null;
    previous?.source.dispose?.();
    changed.current = false;
    forms.current.clear();
    pending.current.clear();
    setSession(null);
  }, []);
  useEffect(
    () => () => {
      active.current?.source.dispose?.();
      active.current = null;
    },
    [],
  );
  const hasChanges = useCallback(
    () => changed.current || forms.current.size > 0 || pending.current.size > 0,
    [],
  );
  const markChanged = useCallback((source: StudioDataSource) => {
    if (active.current?.source === source) changed.current = true;
  }, []);
  const trackPending = useCallback((source: StudioDataSource) => {
    if (active.current?.source !== source) return () => {};
    const key = Symbol();
    pending.current.add(key);
    return () => {
      pending.current.delete(key);
    };
  }, []);
  const reportForm = useCallback(
    (source: StudioDataSource | undefined, key: symbol, dirty: boolean) => {
      if (active.current?.source !== source) return;
      if (dirty) forms.current.add(key);
      else forms.current.delete(key);
    },
    [],
  );
  return (
    <DemoSessionContext
      value={{
        session,
        start,
        reset,
        exit,
        hasChanges,
        markChanged,
        trackPending,
        reportForm,
      }}
    >
      {children}
    </DemoSessionContext>
  );
}
