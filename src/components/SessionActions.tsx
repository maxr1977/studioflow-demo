import { startTransition, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOptionalDemoSession } from '../app/demo-session-context';
import { routes } from '../app/routes';
import { sessionDe as copy } from '../content/session-de';
import ui from './ui.module.css';
import { trapDialogFocus } from './dialog-focus';

export function SessionActions() {
  const session = useOptionalDemoSession();
  const navigate = useNavigate();
  const [action, setAction] = useState<'reset' | 'exit' | null>(null);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    if (action && !dialog.current?.open) {
      dialog.current?.showModal();
      cancel.current?.focus();
    } else if (!action && dialog.current?.open) dialog.current.close();
  }, [action]);
  if (!session?.session) return null;
  function open(kind: 'reset' | 'exit', target: HTMLButtonElement) {
    trigger.current = target;
    setError('');
    setAction(kind);
  }
  function leave() {
    // Router navigation is a transition. End the session at the same priority
    // so the inactive workspace guard cannot overtake the home navigation.
    startTransition(() => {
      session?.exit();
      void navigate(routes.home, { replace: true });
    });
  }
  function confirm() {
    if (busy.current) return;
    busy.current = true;
    try {
      if (action === 'reset') {
        session?.reset();
        void navigate(routes.dashboard, { replace: true });
      } else leave();
      dialog.current?.close();
    } catch {
      setError(copy.operationError);
    } finally {
      busy.current = false;
    }
  }
  return (
    <>
      <div className={ui.actions} id="demo-actions">
        <button
          className={ui.textLink}
          type="button"
          onClick={(e) => open('reset', e.currentTarget)}
        >
          {copy.reset}
        </button>
        <button
          className={ui.textLink}
          type="button"
          onClick={(e) => {
            if (session.hasChanges()) open('exit', e.currentTarget);
            else leave();
          }}
        >
          {copy.exit}
        </button>
      </div>
      <dialog
        onKeyDown={trapDialogFocus}
        ref={dialog}
        className={ui.confirm}
        aria-labelledby="session-dialog-title"
        aria-describedby="session-dialog-body"
        onCancel={() => setAction(null)}
        onClose={() => {
          setAction(null);
          if (trigger.current?.isConnected) trigger.current.focus();
        }}
      >
        <h2 id="session-dialog-title">
          {action === 'reset' ? copy.resetTitle : copy.exitTitle}
        </h2>
        <p id="session-dialog-body">
          {action === 'reset' ? copy.resetBody : copy.exitBody}
        </p>
        {error && (
          <p role="alert" className={ui.operationError}>
            {error}
          </p>
        )}
        <div className={ui.actions}>
          <button
            ref={cancel}
            type="button"
            className={ui.secondary}
            onClick={() => dialog.current?.close()}
          >
            {copy.cancel}
          </button>
          <button type="button" className={ui.destructive} onClick={confirm}>
            {action === 'reset' ? copy.resetConfirm : copy.exitConfirm}
          </button>
        </div>
      </dialog>
    </>
  );
}
