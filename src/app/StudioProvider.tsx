import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { de } from '../content/de';
import { demoDe, demoErrorMessage } from '../content/demo-de';
import { DemoError } from '../domain/DemoError';
import type {
  CustomerInput,
  OrderInput,
  StudioDataSource,
  StudioSnapshot,
} from '../domain/types';
import { StudioContext } from './studio-context';
import { useOptionalDemoSession } from './demo-session-context';
import { sessionDe } from '../content/session-de';

// Adapted from StudioFlow: retain snapshot/mutation/retry composition and request
// generations. Memory loads contain all details; route IDs are handled by pages.
export function StudioProvider({
  source,
  children,
  initialNotice = '',
}: {
  source: StudioDataSource;
  children: ReactNode;
  initialNotice?: string;
}) {
  const { pathname } = useLocation();
  const session = useOptionalDemoSession();
  const [snapshot, setSnapshot] = useState<StudioSnapshot>({
    asOf: new Date().toISOString(),
    orders: [],
    customers: [],
  });
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadedSource, setLoadedSource] = useState<StudioDataSource | null>(
    null,
  );
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState(initialNotice);
  const [errorMessage, setErrorMessage] = useState('');
  const busy = useRef<{ source: StudioDataSource; token: symbol } | null>(null);
  const generation = useRef(0);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const version = ++generation.current;
    const epoch = source.generation;
    source.load(undefined, controller.signal).then(
      (data) => {
        if (
          version === generation.current &&
          !controller.signal.aborted &&
          epoch === source.generation
        ) {
          setSnapshot(data);
          setLoadedSource(source);
          setState('ready');
          setErrorMessage('');
        }
      },
      (error: unknown) => {
        if (version === generation.current && !controller.signal.aborted) {
          setLoadedSource(source);
          setState('error');
          setErrorMessage(demoErrorMessage(error));
        }
      },
    );
    return () => {
      controller.abort();
    };
  }, [source, revision, pathname]);

  async function mutate<T>(
    write: () => Promise<T>,
    message: string,
  ): Promise<T> {
    if (busy.current?.source === source) throw new DemoError('BUSY');
    const token = Symbol();
    busy.current = { source, token };
    const version = ++generation.current;
    const epoch = source.generation;
    const current = () =>
      mounted.current &&
      version === generation.current &&
      epoch === source.generation;
    const release = session?.trackPending(source);
    try {
      const result = await write();
      session?.markChanged(source);
      if (!current()) throw new DemoError('CANCELLED');
      setNotice(message);
      try {
        const data = await source.load();
        if (!current()) throw new DemoError('CANCELLED');
        setSnapshot(data);
        setLoadedSource(source);
        setState('ready');
        setErrorMessage('');
      } catch (error) {
        if (!current()) throw new DemoError('CANCELLED');
        if (current()) {
          setState('error');
          setErrorMessage(demoErrorMessage(error));
          setNotice(message + ' ' + demoDe.refreshFailed);
        }
      }
      return result;
    } finally {
      release?.();
      if (busy.current?.token === token) busy.current = null;
      // Navigation/retry during a write must read again after the write settles.
      if (
        mounted.current &&
        version !== generation.current &&
        epoch === source.generation
      )
        setRevision((value) => value + 1);
    }
  }
  async function saveOrder(value: OrderInput, id?: string) {
    if (!source.saveOrder) throw new DemoError('READ_ONLY');
    return (
      await mutate(
        () => source.saveOrder!(value, id),
        id ? de.orderEdited : de.orderAdded,
      )
    ).id;
  }
  async function saveCustomer(value: CustomerInput, id?: string) {
    if (!source.saveCustomer) throw new DemoError('READ_ONLY');
    return (
      await mutate(
        () => source.saveCustomer!(value, id),
        id ? de.customerEdited : de.customerAdded,
      )
    ).id;
  }
  async function deleteOrder(id: string) {
    if (!source.deleteOrder) throw new DemoError('READ_ONLY');
    await mutate(() => source.deleteOrder!(id), demoDe.deletedOrder);
  }
  async function deleteCustomer(id: string) {
    if (!source.deleteCustomer) throw new DemoError('READ_ONLY');
    await mutate(() => source.deleteCustomer!(id), demoDe.deletedCustomer);
  }
  return (
    <StudioContext
      value={{
        snapshot,
        state: loadedSource !== source ? 'loading' : state,
        notice,
        persistent: false,
        sessionNote: sessionDe.formNote,
        errorMessage,
        saveOrder,
        saveCustomer,
        deleteOrder,
        deleteCustomer,
        dismissNotice: () => setNotice(''),
        retry: () => {
          if (state !== 'ready') setState('loading');
          setRevision((value) => value + 1);
        },
      }}
    >
      {children}
    </StudioContext>
  );
}
