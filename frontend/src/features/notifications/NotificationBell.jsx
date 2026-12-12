import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { keys, useApiMutation } from '@/api/hooks';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '@/api/endpoints';
import { readSession } from '@/auth/session';
import { config } from '@/config';
import { formatUtcDateTime } from '@/lib/dates';
import { ErrorMessage, Spinner } from '@/ui/QueryState';

/**
 * Live notifications: the list is loaded over REST, new items arrive through the
 * SignalR hub (/hubs/notifications). Polling is only a slow fallback for when the
 * socket cannot connect.
 */
function useNotifications() {
  const queryClient = useQueryClient();
  const [live, setLive] = useState(false);

  const query = useQuery({
    queryKey: keys.notifications,
    queryFn: getNotifications,
    refetchInterval: live ? false : 60_000,
  });

  useEffect(() => {
    let stopped = false;
    let connection = null;

    // The SignalR client is loaded on demand: anonymous visitors never need it.
    import('@microsoft/signalr').then(({ HubConnectionBuilder, LogLevel }) => {
      if (stopped) return;
      connection = new HubConnectionBuilder()
        .withUrl(config.hubUrl, { accessTokenFactory: () => readSession()?.token ?? '' })
        .withAutomaticReconnect()
        .configureLogging(LogLevel.None)
        .build();

      connection.on('ReceiveNotification', (notification) => {
        queryClient.setQueryData(keys.notifications, (list = []) =>
          list.some((n) => n.id === notification.id) ? list : [notification, ...list],
        );
      });
      connection.onreconnecting(() => setLive(false));
      connection.onreconnected(() => {
        setLive(true);
        queryClient.invalidateQueries({ queryKey: keys.notifications });
      });
      connection.onclose(() => setLive(false));
      connection
        .start()
        .then(() => !stopped && setLive(true))
        .catch(() => setLive(false));
    });

    return () => {
      stopped = true;
      connection?.stop();
    };
  }, [queryClient]);

  return query;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const query = useNotifications();
  const markOne = useApiMutation(markNotificationRead, { invalidate: [keys.notifications] });
  const markAll = useApiMutation(markAllNotificationsRead, { invalidate: [keys.notifications] });

  const notifications = query.data ?? [];
  const unread = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const busy = markOne.isPending || markAll.isPending;

  return (
    <div className="bell" ref={rootRef}>
      <button
        type="button"
        className="icon-button bell-button"
        aria-label={unread ? `Уведомления, непрочитанных: ${unread}` : 'Уведомления'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {unread > 0 && <span className="bell-count">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <section className="bell-panel" aria-label="Уведомления">
          <header>
            <h3>Уведомления</h3>
            <button type="button" className="link-button" disabled={busy || !unread} onClick={() => markAll.mutate()}>
              Прочитать все
            </button>
          </header>
          {query.isPending && <Spinner />}
          <ErrorMessage error={query.error ?? markOne.error ?? markAll.error} />
          {query.isSuccess && !notifications.length && <p className="muted">Уведомлений пока нет.</p>}
          <ul>
            {notifications.map((n) => (
              <li key={n.id} className={n.isRead ? '' : 'unread'}>
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <div className="bell-meta">
                  <time>{formatUtcDateTime(n.createdAt)}</time>
                  {!n.isRead && (
                    <button type="button" className="link-button" disabled={busy} onClick={() => markOne.mutate(n.id)}>
                      Прочитано
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
