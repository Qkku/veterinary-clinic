import { formatLocalDateTime, timePart } from '@/lib/dates';
import { appointmentStatus } from '@/lib/statuses';
import { StatusBadge } from '@/ui/StatusBadge';

export function AppointmentCard({ appointment: a, children }) {
  return (
    <article className="card appointment-card">
      <div className="appointment-head">
        <h3>{a.serviceName}</h3>
        <StatusBadge value={a.status} labels={appointmentStatus} />
      </div>
      <p>
        {formatLocalDateTime(a.startDatetime)} – {timePart(a.endDatetime)}
      </p>
      <p className="muted small">
        Мастер {a.groomerName} · {a.petName}
      </p>
      {a.comment && <p className="small">Комментарий: {a.comment}</p>}
      {children}
    </article>
  );
}
