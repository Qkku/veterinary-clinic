import { useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { getGroomerWeek } from '@/api/endpoints';
import { PageHeader } from '@/layouts/PanelLayout';
import { formatDay, fromDateKey, timePart, todayKey } from '@/lib/dates';
import { formatYears } from '@/lib/format';
import { calendarAppointments, monthGrid, monthKeyOf, shiftMonth, workingIntervals } from '@/lib/schedule';
import { appointmentStatus, petSize, timeOffType } from '@/lib/statuses';
import { Button } from '@/ui/Button';
import { Modal } from '@/ui/Modal';
import { ErrorMessage, Spinner } from '@/ui/QueryState';
import { StatusBadge } from '@/ui/StatusBadge';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const monthTitle = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' });

function DayDetails({ day, onClose }) {
  const hours = workingIntervals(day.date, day.schedules, day.timeOffs);
  const appointments = calendarAppointments(day.appointments);

  return (
    <Modal title={formatDay(day.date)} onClose={onClose}>
      <h3>Рабочее время</h3>
      <p>{hours.length ? hours.join(', ') : 'Нерабочий день'}</p>
      {day.timeOffs.map((off) => (
        <p key={off.id} className="badge badge-warning">
          {timeOffType[off.type] ?? 'Отсутствие'}
          {off.comment && ` · ${off.comment}`}
        </p>
      ))}

      <h3>Записи</h3>
      {!appointments.length && <p className="muted">Записей нет.</p>}
      <div className="stack">
        {appointments.map((a) => (
          <article key={a.id} className="card appointment-card">
            <div className="appointment-head">
              <strong>
                {timePart(a.startDatetime)}–{timePart(a.endDatetime)} · {a.service.name}
              </strong>
              <StatusBadge value={a.status} labels={appointmentStatus} />
            </div>
            <p className="small">
              Клиент: {a.client.name}
              {a.client.phone && <>, {a.client.phone}</>}
            </p>
            <p className="small">
              Питомец: {[a.pet.name, a.pet.breed, a.pet.age != null && formatYears(a.pet.age), petSize[a.pet.size]].filter(Boolean).join(' · ')}
            </p>
            {a.pet.notes && <p className="small">Особенности: {a.pet.notes}</p>}
            {a.comment && <p className="small">Комментарий: {a.comment}</p>}
          </article>
        ))}
      </div>
    </Modal>
  );
}

export function MonthSchedulePage() {
  const today = todayKey();
  const [month, setMonth] = useState(() => monthKeyOf(new Date()));
  const [selected, setSelected] = useState(null);
  const { cells, weeks } = monthGrid(month);

  // The API returns one week per request; weeks shared by two months are cached once.
  const weekQueries = useQueries({
    queries: weeks.map((monday) => ({
      queryKey: ['groomer-week', monday],
      queryFn: ({ signal }) => getGroomerWeek(monday, { signal }),
    })),
  });
  const pending = weekQueries.some((q) => q.isPending);
  const failed = weekQueries.find((q) => q.isError);
  const days = new Map(weekQueries.flatMap((q) => q.data?.days ?? []).map((d) => [d.date, d]));

  return (
    <>
      <PageHeader title="Расписание" />
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: 16, marginBottom: 16 }}>
        <Button aria-label="Предыдущий месяц" onClick={() => setMonth(m => shiftMonth(m, -1))}>← Предыдущий месяц</Button>
        <strong style={{ fontSize: '1.35rem', textTransform: 'capitalize' }}>{monthTitle.format(fromDateKey(month))}</strong>
        <div className="actions">
          <Button onClick={() => setMonth(m => shiftMonth(m, 1))}>Следующий месяц →</Button>
          <Button variant="secondary" onClick={() => setMonth(monthKeyOf(new Date()))}>Сегодня</Button>
        </div>
      </div>

      <ErrorMessage error={failed?.error} onRetry={() => weekQueries.forEach((q) => q.isError && q.refetch())} />
      {pending && <Spinner label="Загружаем расписание…" />}

      <div className="calendar-scroll">
        <div className="month-grid">
          {WEEKDAYS.map((name) => (
            <span key={name} className="month-weekday">
              {name}
            </span>
          ))}
          {cells.map((date, i) => {
            if (!date) return <span key={`blank-${i}`} className="month-day blank" />;
            const day = days.get(date);
            const hours = day ? workingIntervals(date, day.schedules, day.timeOffs) : [];
            const appointments = calendarAppointments(day?.appointments);
            const classes = ['month-day', date === today && 'today', !hours.length && 'off'].filter(Boolean).join(' ');
            return (
              <button key={date} type="button" className={classes} disabled={!day} onClick={() => setSelected(day)}>
                <span className="month-day-number">{Number(date.slice(8))}</span>
                {hours.length > 0 && <small className="muted">{hours.join(', ')}</small>}
                {day?.timeOffs.map((off) => (
                  <small key={off.id} className="badge badge-warning">
                    {timeOffType[off.type] ?? 'Отсутствие'}
                  </small>
                ))}
                {appointments.map((a) => (
                  <small key={a.id} className={a.status === 'completed' ? 'event event-done' : 'event'}>
                    {timePart(a.startDatetime)} {a.service.name}
                  </small>
                ))}
              </button>
            );
          })}
        </div>
      </div>

      {selected && <DayDetails day={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
