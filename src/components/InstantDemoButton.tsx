import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDemoSession } from '../app/demo-session-context';
import { routes } from '../app/routes';
import { sessionDe } from '../content/session-de';
import ui from './ui.module.css';

export function InstantDemoButton({ fresh = false }: { fresh?: boolean }) {
  const session = useDemoSession();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  if (session.session && !fresh)
    return (
      <Link className={ui.primary} to={routes.dashboard}>
        {sessionDe.resume}
      </Link>
    );
  return (
    <>
      <button
        type="button"
        className={ui.primary}
        onClick={() => {
          try {
            session.start();
            void navigate(routes.dashboard, { replace: true });
          } catch {
            setError(sessionDe.operationError);
          }
        }}
      >
        {sessionDe.instant}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
