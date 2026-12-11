import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getGroomerSchedule, setGroomerSchedule } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { datePart, formatLocalDateTime, todayKey } from '@/lib/dates';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/form';
import { Notice, QueryState } from '@/ui/QueryState';
import { WEEKDAY_NAMES } from './stats';
import { adminKeys } from './data';

const SLOT_OPTIONS = [15, 20, 30, 45, 60, 90, 120];

/** Current pattern (rows still in effect today) grouped by weekday. */
function patternFrom(rows) {
  const today = todayKey();
  const current = rows.filter((r) => r.isActive !== false && (!r.validTo || datePart(r.validTo) >= today));
  const days = Object.fromEntries(WEEKDAY_NAMES.map((_, i) => [i + 1, []]));
  for (const row of current) {
    days[row.dayOfWeek].push({ start: row.startTime.slice(0, 5), end: row.endTime.slice(0, 5) });
  }
  Object.values(days).forEach((list) => list.sort((a, b) => a.start.localeCompare(b.start)));
  return { days, slot: current[0]?.slotDurationMinutes ?? 30 };
}

function validate(days) {
  for (const [day, intervals] of Object.entries(days)) {
    const sorted = [...intervals].sort((a, b) => a.start.localeCompare(b.start));
    for (let i = 0; i < sorted.length; i++) {
      if (!sorted[i].start || !sorted[i].end || sorted[i].start >= sorted[i].end) {
        return `${WEEKDAY_NAMES[day - 1]}: конец смены должен быть позже начала.`;
      }
      if (i > 0 && sorted[i - 1].end > sorted[i].start) return `${WEEKDAY_NAMES[day - 1]}: интервалы пересекаются.`;
    }
  }
  return '';
}

function EditorForm({ groomer, initial }) {
  const [validFrom, setValidFrom] = useState(todayKey());
  const [validTo, setValidTo] = useState('');
  const [slot, setSlot] = useState(initial.slot);
  const [days, setDays] = useState(initial.days);
  const [error, setError] = useState('');

  const save = useApiMutation(
    () =>
      setGroomerSchedule(groomer.id, {
        validFrom,
        validTo: validTo || null,
        slotDurationMinutes: Number(slot),
        days: Object.entries(days)
          .filter(([, intervals]) => intervals.length)
          .map(([day, intervals]) => ({
            dayOfWeek: Number(day),
            intervals: intervals.map((i) => ({ startTime: `${i.start}:00`, endTime: `${i.end}:00` })),
          })),
      }),
    { invalidate: [adminKeys.schedule(groomer.id), ['slots']] },
  );

  const update = (day, index, patch) =>
    setDays((d) => ({ ...d, [day]: d[day].map((interval, i) => (i === index ? { ...interval, ...patch } : interval)) }));
  const add = (day) => setDays((d) => ({ ...d, [day]: [...d[day], { start: '09:00', end: '18:00' }] }));
  const remove = (day, index) => setDays((d) => ({ ...d, [day]: d[day].filter((_, i) => i !== index) }));

  const conflicts = save.error?.data?.conflicts ?? [];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const problem = validate(days);
        setError(problem);
        if (!problem) save.mutate();
      }}
    >
      <fieldset disabled={save.isPending}>
        <div className="form-row form-row-3">
          <Field label="Действует с">
            {(props) => <input {...props} type="date" required min={todayKey()} value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />}
          </Field>
          <Field label="По" hint="Пусто — бессрочно">
            {(props) => <input {...props} type="date" min={validFrom} value={validTo} onChange={(e) => setValidTo(e.target.value)} />}
          </Field>
          <Field label="Шаг записи">
            {(props) => (
              <select {...props} value={slot} onChange={(e) => setSlot(e.target.value)}>
                {SLOT_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m} мин
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <div className="schedule-days">
          {WEEKDAY_NAMES.map((name, i) => {
            const day = i + 1;
            return (
              <div key={day} className="schedule-day">
                <strong>{name}</strong>
                <div className="schedule-intervals">
                  {!days[day].length && <span className="muted small">Выходной</span>}
                  {days[day].map((interval, index) => (
                    <span key={index} className="schedule-interval">
                      <input type="time" aria-label={`${name}, начало`} value={interval.start} onChange={(e) => update(day, index, { start: e.target.value })} />
                      –
                      <input type="time" aria-label={`${name}, конец`} value={interval.end} onChange={(e) => update(day, index, { end: e.target.value })} />
                      <button type="button" className="icon-button" aria-label={`Убрать интервал, ${name}`} onClick={() => remove(day, index)}>
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <Button variant="ghost" size="sm" onClick={() => add(day)}>
                  + интервал
                </Button>
              </div>
            );
          })}
        </div>
      </fieldset>

      <Notice message={error} kind="error" />
      <Notice message={save.error?.message} kind="error" />
      {conflicts.length > 0 && (
        <ul className="list small">
          {conflicts.map((c) => (
            <li key={c.id}>Запись на {formatLocalDateTime(c.startDatetime)} не попадает в новый график</li>
          ))}
        </ul>
      )}
      <Notice message={save.isSuccess ? 'График сохранён.' : ''} />
      <div className="actions actions-end">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Сохраняем…' : 'Сохранить график'}
        </Button>
      </div>
    </form>
  );
}

/** Weekly working pattern of a groomer. The server replaces the schedule from `validFrom` on. */
export function ScheduleEditor({ groomer }) {
  const schedule = useQuery({
    queryKey: adminKeys.schedule(groomer.id),
    queryFn: ({ signal }) => getGroomerSchedule(groomer.id, { signal }),
  });

  return (
    <QueryState query={schedule}>
      {(rows) => <EditorForm groomer={groomer} initial={patternFrom(rows)} />}
    </QueryState>
  );
}
