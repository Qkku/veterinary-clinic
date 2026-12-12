import { useState } from 'react';
import { decideLeaveRequest } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { PageHeader } from '@/layouts/PanelLayout';
import { formatDay, formatUtcDay } from '@/lib/dates';
import { leaveStatus } from '@/lib/statuses';
import { Button } from '@/ui/Button';
import { Notice, QueryState } from '@/ui/QueryState';
import { StatusBadge } from '@/ui/StatusBadge';
import { adminKeys, useLeaveRequests } from './data';

export function LeaveRequestsAdmin() {
  const requests = useLeaveRequests();
  const [message, setMessage] = useState('');
  const decide = useApiMutation(({ id, status }) => decideLeaveRequest(id, status), {
    // Approval creates a time-off on the server, which changes calendars and free slots.
    invalidate: [adminKeys.leaveRequests, adminKeys.timeOffs, ['slots']],
    onSuccess: (_, { status }) => setMessage(status === 'approved' ? 'Отпуск одобрен и внесён в график.' : 'Заявка отклонена.'),
  });

  return (
    <>
      <PageHeader title="Заявки на отпуск" />
      <Notice message={message} onClose={() => setMessage('')} />
      <Notice message={decide.error?.message} kind="error" />
      <QueryState query={requests} empty="Заявок нет.">
        {(rows) => (
          <ul className="list">
            {rows.map((r) => (
              <li key={r.id}>
                <div>
                  <strong>
                    {r.groomerName}: {formatDay(r.startDate)} — {formatDay(r.endDate)}
                  </strong>
                  <p className="muted small">
                    {r.reason} · подана {formatUtcDay(r.createdAt)}
                  </p>
                </div>
                {r.status === 'pending' ? (
                  <div className="actions">
                    <Button size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, status: 'approved' })}>
                      Одобрить
                    </Button>
                    <Button variant="ghost" size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, status: 'rejected' })}>
                      Отклонить
                    </Button>
                  </div>
                ) : (
                  <StatusBadge value={r.status} labels={leaveStatus} />
                )}
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </>
  );
}
