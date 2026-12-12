import { useState } from 'react';
import { deleteReview, moderateReview } from '@/api/endpoints';
import { keys, useApiMutation } from '@/api/hooks';
import { PageHeader } from '@/layouts/PanelLayout';
import { formatUtcDateTime } from '@/lib/dates';
import { reviewStatus } from '@/lib/statuses';
import { Button } from '@/ui/Button';
import { ConfirmDialog } from '@/ui/Modal';
import { PawRating } from '@/ui/Paws';
import { ReviewPhoto } from '@/features/catalog/components';
import { Notice, QueryState } from '@/ui/QueryState';
import { StatusBadge } from '@/ui/StatusBadge';
import { BanDialog } from './ClientsAdmin';
import { adminKeys, useAllReviews, useUsers } from './data';

const filters = [
  { value: 'pending', label: 'На модерации' },
  { value: 'approved', label: 'Опубликованные' },
  { value: 'rejected', label: 'Отклонённые' },
  { value: '', label: 'Все' },
];

export function ReviewsAdmin() {
  const reviews = useAllReviews();
  const users = useUsers();
  const [status, setStatus] = useState('pending');
  const [removing, setRemoving] = useState(null);
  const [banning, setBanning] = useState(null);
  const [message, setMessage] = useState('');

  const invalidate = [adminKeys.reviews, keys.publicReviews];
  const moderate = useApiMutation(({ id, status: next }) => moderateReview(id, next), { invalidate });
  const remove = useApiMutation((review) => deleteReview(review.id), {
    invalidate,
    onSuccess: () => {
      setRemoving(null);
      setMessage('Отзыв удалён.');
    },
  });
  const author = (review) => users.data?.find((u) => u.id === review.userId);

  return (
    <>
      <PageHeader title="Отзывы" />
      <div className="segmented segmented-inline" role="group" aria-label="Фильтр отзывов">
        {filters.map((f) => (
          <button key={f.value} type="button" aria-pressed={status === f.value} onClick={() => setStatus(f.value)}>
            {f.label}
          </button>
        ))}
      </div>
      <Notice message={message} onClose={() => setMessage('')} />
      <Notice message={moderate.error?.message} kind="error" />

      <QueryState query={reviews}>
        {(rows) => {
          const shown = rows.filter((r) => !status || r.status === status);
          if (!shown.length) return <p className="muted empty">Здесь пусто.</p>;
          return (
            <div className="stack">
              {shown.map((r) => {
                const user = author(r);
                return (
                  <article key={r.id} className={`card review-card${r.imageUrl ? ' review-card-with-photo' : ''}`}>
                    {r.imageUrl && <ReviewPhoto imageUrl={r.imageUrl} />}
                    <div className="appointment-head">
                      <PawRating value={r.rating} />
                      <StatusBadge value={r.status} labels={reviewStatus} />
                    </div>
                    {r.text ? <p className="review-text">{r.text}</p> : <p className="muted">Без текста</p>}
                    <p className="muted small">
                      {r.userName} о мастере {r.groomerName} · {formatUtcDateTime(r.createdAt)}
                    </p>
                    <div className="actions">
                      {r.status !== 'approved' && (
                        <Button size="sm" disabled={moderate.isPending} onClick={() => moderate.mutate({ id: r.id, status: 'approved' })}>
                          Опубликовать
                        </Button>
                      )}
                      {r.status !== 'rejected' && (
                        <Button variant="secondary" size="sm" disabled={moderate.isPending} onClick={() => moderate.mutate({ id: r.id, status: 'rejected' })}>
                          {r.status === 'approved' ? 'Снять с публикации' : 'Отклонить'}
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => setRemoving(r)}>
                        Удалить
                      </Button>
                      {user && !user.isAdmin && !user.isBanned && (
                        <Button variant="ghost" size="sm" onClick={() => setBanning(user)}>
                          Заблокировать автора
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          );
        }}
      </QueryState>

      {removing && (
        <ConfirmDialog
          title="Удалить отзыв"
          message="Отзыв будет удалён без возможности восстановления."
          confirmLabel="Удалить"
          mutation={remove}
          onConfirm={() => remove.mutate(removing)}
          onClose={() => {
            remove.reset();
            setRemoving(null);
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
