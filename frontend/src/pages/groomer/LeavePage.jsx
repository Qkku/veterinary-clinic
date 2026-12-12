import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createLeaveRequest, getMyLeaveRequests, getTimeOffs } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { useAuth } from '@/auth/context';
import { PageHeader } from '@/layouts/PanelLayout';
import { addMonthsKey, datePart, formatDay, todayKey } from '@/lib/dates';
import { leaveStatus, timeOffType } from '@/lib/statuses';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/form';
import { Notice, QueryState } from '@/ui/QueryState';
import { StatusBadge } from '@/ui/StatusBadge';

// LeaveRequestsController rejects requests that start earlier than three months from today.
const NOTICE_MONTHS = 3;

function LeaveRequestForm() {
  const earliest = addMonthsKey(todayKey(), NOTICE_MONTHS);
  const [from, setFrom] = useState(earliest);
  const [to, setTo] = useState(earliest);
  const [reason, setReason] = useState('');

  const send = useApiMutation(() => createLeaveRequest({ startDate: from, endDate: to, reason: reason.trim() }), {
    invalidate: [['leave-requests', 'mine']],
    onSuccess: () => setReason(''),
  });

  const duration = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
  const maxEnd = from ? new Date(Date.parse(from) + 59 * 86400000).toISOString().slice(0, 10) : undefined;
  const valid = duration <= 60 && from >= earliest && to >= from && reason.trim().length > 0;

  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) send.mutate();
      }}
    >
      <h2>Новая заявка</h2>
      <p className="muted small">Отпуск согласуется заранее: начало — не раньше {formatDay(earliest)}.</p>
      <p className="muted small">До 60 календарных дней за одну заявку и суммарно за календарный год.</p>
      {duration > 60 && <Notice kind="error" message="Максимальная продолжительность отпуска — 60 дней." />}
      <fieldset disabled={send.isPending}>
        <div className="form-row">
          <Field label="Первый день">
            {(props) => (
              <input
                {...props}
                type="date"
                required
                min={earliest}
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  if (to < e.target.value) setTo(e.target.value);
                }}
              />
            )}
          </Field>
          <Field label="Последний день">
            {(props) => <input {...props} type="date" required min={from} max={maxEnd} value={to} onChange={(e) => setTo(e.target.value)} />}
          </Field>
        </div>
        <Field label="Причина">
          {(props) => <textarea {...props} required rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </fieldset>
      <Notice message={send.isSuccess ? 'Заявка отправлена администратору.' : ''} />
      <Notice message={send.error?.message} kind="error" />
      <Button type="submit" disabled={!valid || send.isPending}>
        {send.isPending ? 'Отправляем…' : 'Отправить заявку'}
      </Button>
    </form>
  );
}

export function LeavePage() {
  const { user } = useAuth();
  const requests = useQuery({ queryKey: ['leave-requests', 'mine'], queryFn: getMyLeaveRequests });
  const timeOffs = useQuery({
    queryKey: ['time-offs'],
    queryFn: getTimeOffs,
    // The endpoint lists everyone's absences; the cabinet shows only the current groomer's.
    select: (rows) => rows.filter((t) => String(t.groomerId) === String(user.id) && datePart(t.endDatetime) >= todayKey()),
  });

  return (
    <>
      <PageHeader title="Отпуск" />
      <div className="two-columns">
        <LeaveRequestForm />
        <div>
          <h2>Мои заявки</h2>
          <QueryState query={requests} empty="Заявок пока не было.">
            {(rows) => (
              <ul className="list">
                {rows.map((r) => (
                  <li key={r.id}>
                    <div>
                      <strong>
                        {formatDay(r.startDate)} — {formatDay(r.endDate)}
                      </strong>
                      <p className="muted small">{r.reason}</p>
                    </div>
                    <StatusBadge value={r.status} labels={leaveStatus} />
                  </li>
                ))}
              </ul>
            )}
          </QueryState>

          <h2>Запланированные отсутствия</h2>
          <QueryState query={timeOffs} empty="Нет запланированных отсутствий.">
            {(rows) => (
              <ul className="list">
                {rows.map((t) => (
                  <li key={t.id}>
                    <div>
                      <strong>
                        {formatDay(t.startDatetime)} — {formatDay(t.endDatetime)}
                      </strong>
                      {t.comment && <p className="muted small">{t.comment}</p>}
                    </div>
                    <span className="badge badge-warning">{timeOffType[t.type] ?? 'Отсутствие'}</span>
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </div>
      </div>
    </>
  );
}
