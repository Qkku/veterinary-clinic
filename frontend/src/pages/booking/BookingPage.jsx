import { useState } from 'react';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createAppointment, getAvailableSlots, getMyPets, getMyAppointments } from '@/api/endpoints';
import { isActive, keys, useApiMutation, useGroomers, useServices } from '@/api/hooks';
import { addDays, addMonthsKey, formatDay, formatShortDay, todayKey } from '@/lib/dates';
import { formatRub, plural } from '@/lib/format';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/form';
import { ErrorMessage, Notice, Spinner } from '@/ui/QueryState';

// The API accepts bookings up to three months ahead.
const BOOKING_HORIZON_MONTHS = 3;

/** Drops slots that already started today. */
function upcoming(slots, date) {
  if (!slots) return [];
  const now = new Date();
  return slots.filter((slot) => new Date(`${date}T${slot.time}:00`) > now);
}

const slotsQuery = (date, serviceId, groomerId) => ({
  queryKey: keys.slots(date, serviceId, groomerId),
  queryFn: ({ signal }) => getAvailableSlots({ date, serviceId, groomerId }, { signal }),
  enabled: Boolean(date && serviceId),
});

export function BookingPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const today = todayKey();
  const lastDay = addMonthsKey(today, BOOKING_HORIZON_MONTHS);

  const services = useServices();
  const groomers = useGroomers();
  const pets = useQuery({ queryKey: keys.pets, queryFn: getMyPets });

  const [mode, setMode] = useState(params.get('groomer') ? 'groomer' : 'time');
  const [serviceId, setServiceId] = useState(params.get('service') ?? '');
  const [groomerId, setGroomerId] = useState(params.get('groomer') ?? '');
  const [date, setDate] = useState(mode === 'time' ? today : '');
  const [weekStart, setWeekStart] = useState(today);
  const [time, setTime] = useState('');
  const [petId, setPetId] = useState('');
  const [comment, setComment] = useState('');

  const activeServices = (services.data ?? []).filter(isActive);
  const activeGroomers = (groomers.data ?? []).filter(isActive);
  const service = activeServices.find((s) => String(s.id) === serviceId);
  const groomerName = (id) => activeGroomers.find((g) => String(g.id) === String(id))?.name;

  // "By groomer": one request per visible day, cached per day and reused below.
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).filter((d) => d <= lastDay);
  const weekQueries = useQueries({
    queries: week.map((day) => ({ ...slotsQuery(day, serviceId, groomerId), enabled: mode === 'groomer' && Boolean(serviceId && groomerId) })),
  });

  const slotsForDate = useQuery({
    ...slotsQuery(date, serviceId, mode === 'groomer' ? groomerId : undefined),
    enabled: Boolean(date && serviceId && (mode === 'time' || groomerId)),
  });
  const appointments = useQuery({ queryKey: keys.myAppointments, queryFn: getMyAppointments });
  const overlaps = (slotTime, list) => {
    const start = new Date(`${date}T${slotTime}:00`).getTime();
    const end = start + Number(service?.durationMinutes) * 60000;
    return list.some(a => a.status === 'booked' && new Date(a.startDatetime).getTime() < end && new Date(a.endDatetime).getTime() > start);
  };
  const slots = upcoming(slotsForDate.data, date).filter(s => !overlaps(s.time, appointments.data ?? []));
  const selectedSlot = slots.find((slot) => slot.time === time);
  const groomersAtTime = selectedSlot?.groomers ?? [];

  const book = useApiMutation(async (dto) => {
    const existing = await getMyAppointments();
    if (overlaps(time, existing)) throw new Error('У вас уже есть запись на это время. Выберите другое время.');
    const chosen = dto.groomerId || groomersAtTime[0]?.id;
    if (!chosen) throw new Error('Нет свободного мастера.');
    const result = await createAppointment({ ...dto, groomerId: Number(chosen) });
    return { ...result, groomerId: chosen };
  }, {
    invalidate: [keys.myAppointments],
    onSuccess: (result) =>
      navigate('/booking/success', {
        state: {
          service: service?.name,
          groomer: groomerName(result.groomerId),
          pet: pets.data?.find((p) => String(p.id) === petId)?.name,
          date,
          time,
        },
      }),
  });

  function resetSchedule() {
    setTime('');
    if (mode === 'time') setGroomerId('');
    book.reset();
  }

  function changeMode(next) {
    if (next === mode) return;
    setMode(next);
    setGroomerId('');
    setDate(next === 'time' ? today : '');
    setWeekStart(today);
    resetSchedule();
  }

  function submit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    book.mutate(
      {
        serviceId: Number(serviceId),
        groomerId: Number(groomerId),
        petId: Number(petId),
        startDatetime: `${date}T${time}:00`,
        comment: comment.trim() || null,
      },
      {
        // The slot may have been taken in the meantime: show fresh availability.
        onError: () => {
          setTime('');
          queryClient.invalidateQueries({ queryKey: ['slots'] });
        },
      },
    );
  }

  const canSubmit = Boolean(serviceId && (mode === 'time' || groomerId) && date && selectedSlot && petId) && (mode !== 'time' || !groomerId || groomersAtTime.some(g => String(g.id) === groomerId)) && appointments.isSuccess && !book.isPending;

  const serviceField = (
    <Field label="Услуга">
      {(props) => (
        <select
          {...props}
          required
          value={serviceId}
          onChange={(e) => {
            setServiceId(e.target.value);
            resetSchedule();
          }}
        >
          <option value="">Выберите услугу</option>
          {activeServices.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {s.durationMinutes} мин · {formatRub(s.price)}
            </option>
          ))}
        </select>
      )}
    </Field>
  );

  const timeButtons = (
    <fieldset className="choice-group">
      <legend>Время</legend>
      {!serviceId || !date ? (
        <p className="muted">{mode === 'groomer' ? 'Сначала выберите день.' : 'Выберите услугу и дату.'}</p>
      ) : slotsForDate.isPending ? (
        <Spinner label="Ищем свободное время…" />
      ) : slotsForDate.isError ? (
        <ErrorMessage error={slotsForDate.error} onRetry={slotsForDate.refetch} />
      ) : slots.length === 0 ? (
        <p className="muted">На {formatDay(date)} свободного времени нет.</p>
      ) : (
        <div className="chips">
          {slots.map((slot) => (
            <button
              key={slot.time}
              type="button"
              className={slot.time === time ? 'chip selected' : 'chip'}
              aria-pressed={slot.time === time}
              onClick={() => {
                setTime(slot.time);
                book.reset();
                if (mode === 'time') setGroomerId('');
              }}
            >
              {slot.time}
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );

  return (
    <div className="container page">
      <h1>Онлайн-запись</h1>
      <div className="booking-layout">
        <form className="card booking-form" onSubmit={submit}>
          {appointments.isError && <ErrorMessage error={appointments.error} onRetry={appointments.refetch} />}
          <div className="segmented" role="group" aria-label="Способ записи">
            <button type="button" aria-pressed={mode === 'time'} onClick={() => changeMode('time')}>
              <strong>По дате</strong>
              <small>Любой свободный мастер</small>
            </button>
            <button type="button" aria-pressed={mode === 'groomer'} onClick={() => changeMode('groomer')}>
              <strong>К мастеру</strong>
              <small>Свободные дни конкретного мастера</small>
            </button>
          </div>

          <ErrorMessage error={services.error ?? groomers.error} />
          {serviceField}

          {mode === 'time' ? (
            <>
              <Field label="Дата" hint="Запись открыта на три месяца вперёд.">
                {(props) => (
                  <input
                    {...props}
                    type="date"
                    required
                    min={today}
                    max={lastDay}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setGroomerId('');
                      resetSchedule();
                    }}
                  />
                )}
              </Field>
              {timeButtons}
              {time && (
                <Field label="Мастер">
                  {(props) => (
                    <select {...props} value={groomerId} onChange={(e) => setGroomerId(e.target.value)}>
                      <option value="">Любой свободный мастер</option>
                      {groomersAtTime.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
              )}
            </>
          ) : (
            <>
              <Field label="Мастер">
                {(props) => (
                  <select
                    {...props}
                    required
                    value={groomerId}
                    onChange={(e) => {
                      setGroomerId(e.target.value);
                      setDate('');
                      setWeekStart(today);
                      resetSchedule();
                    }}
                  >
                    <option value="">Выберите мастера</option>
                    {activeGroomers.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>

              <fieldset className="choice-group">
                <legend>День</legend>
                {!serviceId || !groomerId ? (
                  <p className="muted">Выберите услугу и мастера.</p>
                ) : (
                  <>
                    <div className="week-nav">
                      <Button variant="ghost" size="sm" disabled={weekStart <= today} onClick={() => setWeekStart(addDays(weekStart, -7))}>
                        ← Раньше
                      </Button>
                      <span>
                        {formatShortDay(week[0])} — {formatShortDay(week[week.length - 1])}
                      </span>
                      <Button variant="ghost" size="sm" disabled={addDays(weekStart, 7) > lastDay} onClick={() => setWeekStart(addDays(weekStart, 7))}>
                        Позже →
                      </Button>
                    </div>
                    <div className="chips">
                      {week.map((day, i) => {
                        const q = weekQueries[i];
                        const free = upcoming(q.data, day).length;
                        return (
                          <button
                            key={day}
                            type="button"
                            className={day === date ? 'chip day-chip selected' : 'chip day-chip'}
                            aria-pressed={day === date}
                            disabled={!free}
                            onClick={() => {
                              setDate(day);
                              resetSchedule();
                            }}
                          >
                            {formatShortDay(day)}
                            <small>{q.isPending ? '…' : q.isError ? 'ошибка' : free ? `${free} ${plural(free, ['окно', 'окна', 'окон'])}` : 'нет мест'}</small>
                          </button>
                        );
                      })}
                    </div>
                    {weekQueries.some((q) => q.isError) && (
                      <ErrorMessage error={new Error('Не удалось проверить часть дней.')} onRetry={() => weekQueries.forEach((q) => q.refetch())} />
                    )}
                  </>
                )}
              </fieldset>
              {timeButtons}
            </>
          )}

          <Field label="Питомец">
            {(props) => (
              <select {...props} required value={petId} onChange={(e) => setPetId(e.target.value)}>
                <option value="">Выберите питомца</option>
                {(pets.data ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.breed ? ` · ${p.breed}` : ''}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {pets.isSuccess && pets.data.length === 0 && (
            <p className="alert alert-warning">
              Сначала добавьте питомца в <Link to="/account/pets">личном кабинете</Link>.
            </p>
          )}
          <ErrorMessage error={pets.error} onRetry={pets.refetch} />

          <Field label="Комментарий для мастера" hint="Необязательно">
            {(props) => (
              <textarea
                {...props}
                rows={3}
                maxLength={1000}
                placeholder="Например: боится фена, колтуны за ушами"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            )}
          </Field>

          <Notice message={book.error?.message} kind="error" />
          <Button type="submit" className="full" disabled={!canSubmit}>
            {book.isPending ? 'Записываем…' : 'Записаться'}
          </Button>
        </form>

        <aside className="card booking-summary" aria-live="polite">
          <h2>Ваша запись</h2>
          <dl className="facts">
            <dt>Услуга</dt>
            <dd>{service ? `${service.name}, ${formatRub(service.price)}` : '—'}</dd>
            <dt>Мастер</dt>
            <dd>{groomerName(groomerId) ?? (mode === 'time' ? 'Любой свободный мастер' : '—')}</dd>
            <dt>Когда</dt>
            <dd>{date ? `${formatDay(date)}${time ? `, ${time}` : ''}` : '—'}</dd>
            {service && (
              <>
                <dt>Длительность</dt>
                <dd>{service.durationMinutes} мин</dd>
              </>
            )}
          </dl>
          <p className="muted small">Показываем только время, когда мастер работает и свободен на всю длительность услуги.</p>
        </aside>
      </div>
    </div>
  );
}
