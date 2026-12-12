import { useState } from 'react';
import { banUser, unbanUser } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { PageHeader } from '@/layouts/PanelLayout';
import { formatUtcDay } from '@/lib/dates';
import { Button } from '@/ui/Button';
import { ConfirmDialog, Modal } from '@/ui/Modal';
import { Notice, QueryState } from '@/ui/QueryState';
import { StatusBadge } from '@/ui/StatusBadge';
import { adminKeys, useUsers } from './data';

const accountStatus = { active: 'Активен', banned: 'Заблокирован' };

/** Ban/unban confirmation, used from the clients list, appointments and reviews. */
export function BanDialog({ user, onClose, onDone }) {
  const mutation = useApiMutation(() => (user.isBanned ? unbanUser(user.id) : banUser(user.id)), {
    invalidate: [adminKeys.users, adminKeys.appointments],
    onSuccess: (result) => onDone?.(result),
  });
  return (
    <ConfirmDialog
      title={user.isBanned ? 'Разблокировать клиента' : 'Заблокировать клиента'}
      message={
        user.isBanned
          ? `${user.name} снова сможет входить и записываться.`
          : `${user.name} не сможет войти в аккаунт, а его будущие записи будут отменены.`
      }
      confirmLabel={user.isBanned ? 'Разблокировать' : 'Заблокировать'}
      danger={!user.isBanned}
      mutation={mutation}
      onConfirm={() => mutation.mutate()}
      onClose={onClose}
    />
  );
}

export function ClientDetails({ user, onClose, onBan }) {
  return (
    <Modal title={user.name} onClose={onClose}>
      <dl className="facts">
        <dt>Email</dt>
        <dd>{user.email}</dd>
        <dt>Телефон</dt>
        <dd>{user.phone || 'не указан'}</dd>
        <dt>Регистрация</dt>
        <dd>{formatUtcDay(user.createdAt)}</dd>
        <dt>Статус</dt>
        <dd>
          <StatusBadge value={user.isBanned ? 'banned' : 'active'} labels={accountStatus} />
        </dd>
      </dl>
      {!user.isAdmin && (
        <Button variant={user.isBanned ? 'secondary' : 'danger'} onClick={onBan}>
          {user.isBanned ? 'Разблокировать' : 'Заблокировать'}
        </Button>
      )}
    </Modal>
  );
}

export function ClientsAdmin() {
  const users = useUsers();
  const [search, setSearch] = useState('');
  const [onlyBanned, setOnlyBanned] = useState(false);
  const [details, setDetails] = useState(null);
  const [banning, setBanning] = useState(null);
  const [message, setMessage] = useState('');

  const term = search.trim().toLocaleLowerCase('ru');
  const matches = (u) =>
    !u.isAdmin &&
    (!onlyBanned || u.isBanned) &&
    (!term || [u.name, u.email, u.phone].some((v) => String(v ?? '').toLocaleLowerCase('ru').includes(term)));

  return (
    <>
      <PageHeader title="Клиенты" />
      <div className="filters client-filters">
        <input type="search" placeholder="Имя, email или телефон" aria-label="Поиск клиентов" value={search} onChange={(e) => setSearch(e.target.value)} />
        <label className="checkbox">
          <input type="checkbox" checked={onlyBanned} onChange={(e) => setOnlyBanned(e.target.checked)} />
          Только заблокированные
        </label>
      </div>
      <Notice message={message} onClose={() => setMessage('')} />

      <QueryState query={users}>
        {(rows) => {
          const shown = rows.filter(matches);
          if (!shown.length) return <p className="muted empty">Никого не нашли.</p>;
          return (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Имя</th>
                    <th>Email</th>
                    <th>Телефон</th>
                    <th>Статус</th>
                    <th aria-label="Действия" />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <button type="button" className="link-button" onClick={() => setDetails(u)}>
                          {u.name}
                        </button>
                      </td>
                      <td>{u.email}</td>
                      <td>{u.phone || '—'}</td>
                      <td>
                        <StatusBadge value={u.isBanned ? 'banned' : 'active'} labels={accountStatus} />
                      </td>
                      <td className="table-actions">
                        <Button variant={u.isBanned ? 'secondary' : 'ghost'} size="sm" onClick={() => setBanning(u)}>
                          {u.isBanned ? 'Разблокировать' : 'Заблокировать'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }}
      </QueryState>

      {details && (
        <ClientDetails
          user={details}
          onClose={() => setDetails(null)}
          onBan={() => {
            setBanning(details);
            setDetails(null);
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
