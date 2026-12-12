import { useState } from 'react';
import { cancelMyAppointment } from '@/api/endpoints';
import { keys, useApiMutation } from '@/api/hooks';
import { formatLocalDateTime } from '@/lib/dates';
import { Button, ButtonLink } from '@/ui/Button';
import { ConfirmDialog } from '@/ui/Modal';
import { Notice, QueryState } from '@/ui/QueryState';
import { AppointmentCard } from './AppointmentCard';
import { byStartAsc, isUpcoming, useMyAppointments } from './appointments';

export function AppointmentsTab() {
  const appointments = useMyAppointments();
  const [cancelling, setCancelling] = useState(null);
  const [message, setMessage] = useState('');

  const cancel = useApiMutation((a) => cancelMyAppointment(a.id), {
    invalidate: [keys.myAppointments, ['slots']],
    onSuccess: () => {
      setCancelling(null);
      setMessage('Запись отменена.');
    },
  });

  return (
    <>
      <div className="section-header">
        <h2>Предстоящие записи</h2>
        <ButtonLink to="/booking" size="sm">
          Новая запись
        </ButtonLink>
      </div>
      <Notice message={message} onClose={() => setMessage('')} />

      <QueryState query={appointments}>
        {(data) => {
          const upcoming = data.filter((a) => isUpcoming(a)).sort(byStartAsc);
          if (!upcoming.length) return <p className="muted empty">Предстоящих записей нет.</p>;
          return (
            <div className="stack">
              {upcoming.map((a) => (
                <AppointmentCard key={a.id} appointment={a}>
                  <Button variant="ghost" size="sm" onClick={() => setCancelling(a)}>
                    Отменить запись
                  </Button>
                </AppointmentCard>
              ))}
            </div>
          );
        }}
      </QueryState>

      {cancelling && (
        <ConfirmDialog
          title="Отменить запись"
          message={`${cancelling.serviceName}, ${formatLocalDateTime(cancelling.startDatetime)}. Освободившееся время станет доступно другим клиентам.`}
          confirmLabel="Отменить запись"
          mutation={cancel}
          onConfirm={() => cancel.mutate(cancelling)}
          onClose={() => {
            cancel.reset();
            setCancelling(null);
          }}
        />
      )}
    </>
  );
}
