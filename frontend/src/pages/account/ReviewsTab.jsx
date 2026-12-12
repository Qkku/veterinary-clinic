import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { deleteReview, getMyReviews } from '@/api/endpoints';
import { keys, useApiMutation } from '@/api/hooks';
import { formatUtcDay } from '@/lib/dates';
import { Button } from '@/ui/Button';
import { ConfirmDialog } from '@/ui/Modal';
import { PawRating } from '@/ui/Paws';
import { ReviewPhoto } from '@/features/catalog/components';
import { QueryState } from '@/ui/QueryState';

export function ReviewsTab() {
  const reviews = useQuery({ queryKey: keys.myReviews, queryFn: getMyReviews });
  const [removing, setRemoving] = useState(null);
  const remove = useApiMutation((review) => deleteReview(review.id), {
    invalidate: [keys.myReviews, keys.publicReviews],
    onSuccess: () => setRemoving(null),
  });

  return (
    <>
      <h2>Мои отзывы</h2>
      <QueryState query={reviews} empty="Оставить отзыв можно в «Истории» после завершённого визита.">
        {(data) => (
          <div className="stack">
            {data.map((review) => (
              <article key={review.id} className={`card review-card${review.imageUrl ? ' review-card-with-photo' : ''}`}>
                {review.imageUrl && <ReviewPhoto imageUrl={review.imageUrl} />}
                <div className="appointment-head">
                  <strong>Мастер {review.groomerName}</strong>
                  <PawRating value={review.rating} />
                </div>
                {review.text && <p className="review-text">{review.text}</p>}
                <footer className="actions">
                  <span className="muted small">{formatUtcDay(review.createdAt)}</span>
                  <Button variant="ghost" size="sm" onClick={() => setRemoving(review)}>
                    Удалить
                  </Button>
                </footer>
              </article>
            ))}
          </div>
        )}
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
    </>
  );
}
