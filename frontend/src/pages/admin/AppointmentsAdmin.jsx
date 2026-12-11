import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAllAppointments, setAppointmentStatus } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { PageHeader } from '@/layouts/PanelLayout';
import { formatLocalDateTime, parseLocal, timePart, todayKey } from '@/lib/dates';
import { appointmentStatus, isActiveAppointment } from '@/lib/statuses';
import { Button } from '@/ui/Button';
import { ConfirmDialog, Modal } from '@/ui/Modal';
import { Notice, QueryState } from '@/ui/QueryState';
import { StatusBadge } from '@/ui/StatusBadge';
import { BanDialog, ClientDetails } from './ClientsAdmin';
import { adminKeys, useAdminGroomers, useUsers } from './data';

const initialFilters = { dateFrom: todayKey(), dateTo: '', groomerId: '', status: '', search: '' };

const actions = {
  confirmed: { title: 'Подтвердить запись', label: 'Подтвердить', danger: false, text: () => 'Запись получит статус «Подтверждена».' },
  cancelled: {
    title: 'Отменить запись',
    label: 'Отменить запись',
    danger: true,
    text: () => 'Клиент и мастер получат уведомление об отмене, время освободится.',
  },
  no_show: {
    title: 'Отметить неявку',
    label: 'Отметить неявку',
    danger: true,
    text: (a) => `Клиент: ${a.customerName}. После трёх неявок подряд сервер заблокирует аккаунт и отменит будущие записи.`,
  },
};

function availableActions(a, now = new Date()) {
  const started = parseLocal(a.startDatetime) <= now;
  const list = [];
  if (a.status === 'booked' && !started) list.push('confirmed');
  if (isActiveAppointment(a)) list.push('cancelled');
  if (started && ['booked', 'confirmed', 'completed'].includes(a.status)) list.push('no_show');
  return list;
}

function AppointmentDetails({ appointment: a, onClose }) {
  const rows = [
    ['Начало', formatLocalDateTime(a.startDatetime)],
    ['Окончание', timePart(a.endDatetime)],
    ['Услуга', a.serviceName],
    ['Мастер', a.groomerName],
    ['Клиент', a.customerName],
    ['Телефон', a.customerPhone || 'не указан'],
    ['Питомец', a.petName],
    ['Комментарий', a.comment || '—'],
  ];
  return (
    <Modal title="Запись" onClose={onClose}>
      <StatusBadge value={a.status} labels={appointmentStatus} />
      <dl className="facts">
        {rows.map(([label, value]) => (
          <div key={label} className="facts-row">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}

export function AppointmentsAdmin() {
  const groomers = useAdminGroomers();
  const users = useUsers();
  const [draft, setDraft] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [details, setDetails] = useState(null);
  const [pending, setPending] = useState(null); // { appointment, status }
  const [client, setClient] = useState(null);
  const [banning, setBanning] = useState(null);
  const [message, setMessage] = useState('');

  const appointments = useQuery({
    queryKey: [...adminKeys.appointments, filters],
    queryFn: ({ signal }) => getAllAppointments(filters, { signal }),
  });

  const changeStatus = useApiMutation(({ appointment, status }) => setAppointmentStatus(appointment.id, status), {
    invalidate: [adminKeys.appointments, adminKeys.users, ['slots']],
    onSuccess: (result) => {
      setPending(null);
      setMessage(result?.accountBanned ? 'Статус изменён. Клиент заблокирован за повторные неявки.' : 'Статус изменён.');
    },
  });

  const set = (field) => (event) => setDraft((d) => ({ ...d, [field]: event.target.value }));
  const openClient = (userId) => setClient(users.data?.find((u) => u.id === userId) ?? null);

  return (
    <>
      <PageHeader title="Записи" description="По умолчанию показаны записи начиная с сегодняшнего дня." />

      <form
        className="filters"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters(draft);
        }}
      >
        <label>
          С<input type="date" value={draft.dateFrom} onChange={set('dateFrom')} />
        </label>
        <label>
          По<input type="date" min={draft.dateFrom || undefined} value={draft.dateTo} onChange={set('dateTo')} />
        </label>
        <label>
          Мастер
          <select value={draft.groomerId} onChange={set('groomerId')}>
            <option value="">Все</option>
            {(groomers.data ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Статус
          <select value={draft.status} onChange={set('status')}>
            <option value="">Любой</option>
            {Object.entries(appointmentStatus).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grow">
          Поиск
          <input type="search" placeholder="Клиент, телефон, питомец, услуга" value={draft.search} onChange={set('search')} />
        </label>
        <Button type="submit" size="sm">
          Показать
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setDraft(initialFilters);
            setFilters(initialFilters);
          }}
        >
          Сбросить
        </Button>
      </form>

      <Notice message={message} onClose={() => setMessage('')} />

      <QueryState query={appointments} empty="Записей с такими условиями нет.">
        {(rows) => (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Когда</th>
                  <th>Услуга</th>
                  <th>Мастер</th>
                  <th>Клиент</th>
                  <th>Питомец</th>
                  <th>Статус</th>
                  <th aria-label="Действия" />
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <button type="button" className="link-button" onClick={() => setDetails(a)}>
                        {formatLocalDateTime(a.startDatetime)}
                      </button>
                    </td>
                    <td>{a.serviceName}</td>
                    <td>{a.groomerName}</td>
                    <td>
                      <button type="button" className="link-button" onClick={() => openClient(a.userId)}>
                        {a.customerName}
                      </button>
                    </td>
                    <td>{a.petName}</td>
                    <td>
                      <StatusBadge value={a.status} labels={appointmentStatus} />
                    </td>
                    <td className="table-actions">
                      {availableActions(a).map((status) => (
                        <Button
                          key={status}
                          variant={actions[status].danger ? 'ghost' : 'secondary'}
                          size="sm"
                          onClick={() => setPending({ appointment: a, status })}
                        >
                          {actions[status].label}
                        </Button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>

      {details && <AppointmentDetails appointment={details} onClose={() => setDetails(null)} />}
      {pending && (
        <ConfirmDialog
          title={actions[pending.status].title}
          message={`${pending.appointment.serviceName}, ${formatLocalDateTime(pending.appointment.startDatetime)}. ${actions[pending.status].text(pending.appointment)}`}
          confirmLabel={actions[pending.status].label}
          danger={actions[pending.status].danger}
          mutation={changeStatus}
          onConfirm={() => changeStatus.mutate(pending)}
          onClose={() => {
            changeStatus.reset();
            setPending(null);
          }}
        />
      )}
      {client && (
        <ClientDetails
          user={client}
          onClose={() => setClient(null)}
          onBan={() => {
            setBanning(client);
            setClient(null);
          }}
        />
      )}
      {banning && (
        <BanDialog
          user={banning}
          onClose={() => setBanning(null)}
          onDone={(result) => {
            setBanning(null);
            setMessage(result?.message ?? 'Готово.');
          }}
        />
      )}
    </>
  );
}
