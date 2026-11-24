import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudio } from '../app/studio-context';
import { routes } from '../app/routes';
import {
  demoDe,
  demoErrorMessage,
  requiresReadRefresh,
} from '../content/demo-de';

import ui from './ui.module.css';
import { trapDialogFocus } from './dialog-focus';

export function DeleteRecord({
  kind,
  id,
}: {
  kind: 'orders' | 'customers';
  id: string;
}) {
  const { deleteOrder, deleteCustomer, retry } = useStudio(),
    navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null),
    cancel = useRef<HTMLButtonElement>(null),
    busy = useRef(false),
    trigger = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false),
    [error, setError] = useState(''),
    [blocked, setBlocked] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function remove() {
    if (busy.current || blocked) return;
    busy.current = true;
    setPending(true);
    setError('');
    try {
      if (kind === 'orders') await deleteOrder(id);
      else await deleteCustomer(id);
      // The snapshot can remove this component before this continuation runs.
      // Provider rejects stale writes on navigation; a committed deletion must
      // still navigate to its list even when its own detail just unmounted.
      dialog.current?.close();
      void navigate(kind === 'orders' ? routes.orders : routes.customers);
    } catch (reason) {
      if (!active.current) return;
      setError(demoErrorMessage(reason));
      setBlocked(requiresReadRefresh(reason));
    } finally {
      busy.current = false;
      if (active.current) setPending(false);
    }
  }
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={ui.secondary}
        onClick={() => {
          dialog.current?.showModal();
          cancel.current?.focus();
        }}
      >
        {demoDe.delete}
      </button>
      <dialog
        onKeyDown={trapDialogFocus}
        ref={dialog}
        className={ui.confirm}
        aria-labelledby="delete-title"
        aria-describedby="delete-body"
        aria-busy={pending}
        onClose={() => trigger.current?.focus()}
        onCancel={(event) => {
          if (busy.current) event.preventDefault();
        }}
      >
        <h2 id="delete-title">{demoDe.deleteTitle}</h2>
        <p id="delete-body">{demoDe.deleteBody}</p>
        {error && (
          <div role="alert" className={ui.operationError}>
            <p>{error}</p>
            <button
              type="button"
              className={ui.secondary}
              onClick={() => {
                dialog.current?.close();
                retry();
              }}
            >
              {demoDe.refresh}
            </button>
          </div>
        )}
        <div className={ui.actions}>
          <button
            ref={cancel}
            type="button"
            className={ui.secondary}
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            {demoDe.cancel}
          </button>
          <button
            type="button"
            className={ui.destructive}
            disabled={pending || blocked}
            onClick={() => {
              void remove();
            }}
          >
            {pending ? demoDe.deleting : demoDe.delete}
          </button>
        </div>
      </dialog>
    </>
  );
}
