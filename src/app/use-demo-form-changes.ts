import { useEffect, useState } from 'react';
import { useOptionalDemoSession } from './demo-session-context';

export function useDemoFormChanges(fields: object) {
  const session = useOptionalDemoSession();
  const [initial] = useState(() => JSON.stringify(fields));
  const [key] = useState(() => Symbol());
  const serialized = JSON.stringify(fields);
  const report = session?.reportForm;
  const source = session?.session?.source;
  useEffect(() => {
    report?.(source, key, serialized !== initial);
    return () => report?.(source, key, false);
  }, [serialized, initial, key, report, source]);
}
