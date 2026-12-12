import { useEffect, useRef } from 'react';
import { Button } from './Button';

/** Native <dialog>: focus trap, Esc and the backdrop come from the browser. */
export function Modal({ title, onClose, busy = false, wide = false, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const requestClose = () => {
    if (!busy) onClose();
  };

  return (
    <dialog
      ref={ref}
      className={wide ? 'modal modal-wide' : 'modal'}
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) requestClose();
      }}
    >
      <header className="modal-header">
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="icon-button" aria-label="Закрыть" disabled={busy} onClick={requestClose}>
          ×
        </button>
      </header>
      <div className="modal-body">{children}</div>
    </dialog>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'Подтвердить', danger = true, mutation, onConfirm, onClose }) {
  const busy = mutation?.isPending;
  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      <p>{message}</p>
      {mutation?.isError && (
        <p className="alert alert-error" role="alert">
          {mutation.error.message}
        </p>
      )}
      <div className="actions actions-end">
        <Button variant="ghost" disabled={busy} onClick={onClose}>
          Отмена
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} disabled={busy} onClick={onConfirm}>
          {busy ? 'Выполняем…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
