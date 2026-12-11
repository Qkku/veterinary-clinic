import { useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { getAllAppointments, getGroomerSchedule } from '@/api/endpoints';
import { addDays, datePart, formatShortDay, isoWeekday, startOfWeek, timePart, todayKey, weekDays } from '@/lib/dates';
import { calendarAppointments, clipToDay, workingIntervals } from '@/lib/schedule';
import { timeOffType } from '@/lib/statuses';
import { Button } from '@/ui/Button';
import { ErrorMessage, Spinner } from '@/ui/QueryState';
import { adminKeys, useTimeOffs } from './data';

/** Shift rows (AdminGroomerSchedules) that apply on a given day; times come as "09:00:00". */
function shiftsOn(day, schedules = []) {
  return schedules
    .filter(
      (s) =>
        s.isActive !== false &&
        s.dayOfWeek === isoWeekday(day) &&
        datePart(s.validFrom) <= day &&
        (!s.validTo || datePart(s.validTo) >= day),
    )
    .map((s) => ({ startTime: s.startTime.slice(0, 5), endTime: s.endTime.slice(0, 5) }));
}

/** Week grid: rows are groomers, columns are days. Read-only. */
export function WeekCalendar({ groomers }) {
  const [monday, setMonday] = useState(() => startOfWeek(todayKey()));
  const days = weekDays(monday);
  const today = todayKey();

  const schedules = useQueries({
    queries: groomers.map((g) => ({
      queryKey: adminKeys.schedule(g.id),
      queryFn: ({ signal }) => getGroomerSchedule(g.id, { signal }),
    })),
  });
  const appointments = useQuery({
    queryKey: [...adminKeys.appointments, { dateFrom: days[0], dateTo: days[6] }],
    queryFn: ({ signal }) => getAllAppointments({ dateFrom: days[0], dateTo: days[6] }, { signal }),
  });
  const timeOffs = useTimeOffs();

  const loading = appointments.isPending || timeOffs.isPending || schedules.some((q) => q.isPending);
  const error = appointments.error ?? timeOffs.error ?? schedules.find((q) => q.isError)?.error;

  return (
    <div className="week-calendar">
      <div className="week-nav">
        <Button variant="secondary" size="sm" aria-label="Предыдущая неделя" onClick={() => setMonday(addDays(monday, -7))}>
          ←
        </Button>
        <strong>
          {formatShortDay(days[0])} — {formatShortDay(days[6])}
        </strong>
        <Button variant="secondary" size="sm" aria-label="Следующая неделя" onClick={() => setMonday(addDays(monday, 7))}>
          →
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setMonday(startOfWeek(today))}>
          Текущая неделя
        </Button>
      </div>

      <ErrorMessage error={error} />
      {loading ? (
        <Spinner label="Загружаем расписание…" />
      ) : (
        <div className="calendar-scroll">
          <table className="week-table">
            <thead>
              <tr>
                <th scope="col">Мастер</th>
                {days.map((day) => (
                  <th key={day} scope="col" className={day === today ? 'today' : undefined}>
                    {formatShortDay(day)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groomers.map((g, i) => (
                <tr key={g.id}>
                  <th scope="row">{g.name}</th>
                  {days.map((day) => {
                    const absences = (timeOffs.data ?? []).filter((t) => t.groomerId === g.id && clipToDay(t.startDatetime, t.endDatetime, day));
                    const hours = workingIntervals(day, shiftsOn(day, schedules[i].data), absences);
                    const visits = calendarAppointments(appointments.data).filter((a) => a.groomerId === g.id && datePart(a.startDatetime) === day);
                    return (
                      <td key={day} className={hours.length ? undefined : 'off'}>
                        <small className="muted">{hours.length ? hours.join(', ') : 'Выходной'}</small>
                        {absences.map((t) => (
                          <small key={t.id} className="badge badge-warning">
                            {timeOffType[t.type] ?? 'Отсутствие'}
                          </small>
                        ))}
                        {visits.map((a) => (
                          <small key={a.id} className={a.status === 'completed' ? 'event event-done' : 'event'} title={`${a.customerName} · ${a.petName}`}>
                            {timePart(a.startDatetime)}–{timePart(a.endDatetime)} {a.serviceName}
                          </small>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
