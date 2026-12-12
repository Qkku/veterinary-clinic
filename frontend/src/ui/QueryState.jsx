import { Button } from './Button';

export function Spinner({ label = 'Загрузка…' }) {
  return (
    <p className="muted loading" role="status">
      {label}
    </p>
  );
}

export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert alert-error" role="alert">
      <span>{error.message || String(error)}</span>
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={() => onRetry()}>
          Повторить
        </Button>
      )}
    </div>
  );
}

export function Empty({ children }) {
  return <p className="muted empty">{children}</p>;
}

/**
 * Renders loading / error / empty states of a React Query result and hands the data
 * to `children` only when there is something to show.
 */
export function QueryState({ query, empty, loadingLabel, children }) {
  if (query.isPending) return <Spinner label={loadingLabel} />;
  if (query.isError) return <ErrorMessage error={query.error} onRetry={query.refetch} />;
  const data = query.data;
  if (empty && (data == null || (Array.isArray(data) && data.length === 0))) return <Empty>{empty}</Empty>;
  return children(data);
}

export function Notice({ message, kind = 'success', onClose }) {
  if (!message) return null;
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <span>{message}</span>
      {onClose && (
        <button type="button" className="alert-close" aria-label="Скрыть сообщение" onClick={onClose}>
          ×
        </button>
      )}
    </div>
  );
}
