import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createReview, getMyReviews } from '@/api/endpoints';
import { keys, useApiMutation } from '@/api/hooks';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/form';
import { PawRatingInput } from '@/ui/Paws';
import { ErrorMessage, Notice, QueryState } from '@/ui/QueryState';
import { AppointmentCard } from './AppointmentCard';
import { byStartDesc, isUpcoming, useMyAppointments } from './appointments';

function ReviewForm({ appointment, onDone }) {
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const send = useApiMutation(() => createReview({ appointmentId: appointment.id, rating, text: text.trim() || null }), {
    invalidate: [keys.myReviews],
    onSuccess: onDone,
  });

  return (
    <form
      className="review-form"
      onSubmit={(event) => {
        event.preventDefault();
        send.mutate();
      }}
    >
      <PawRatingInput value={rating} onChange={setRating} disabled={send.isPending} />
      <Field label="Отзыв" hint="Появится на сайте после проверки администратором">
        {(props) => (
          <textarea {...props} rows={3} maxLength={1500} disabled={send.isPending} value={text} onChange={(e) => setText(e.target.value)} />
        )}
      </Field>
      <ErrorMessage error={send.error} />
      <Button type="submit" variant="secondary" size="sm" disabled={send.isPending}>
        {send.isPending ? 'Отправляем…' : 'Отправить отзыв'}
      </Button>
    </form>
  );
}

export function HistoryTab() {
  const appointments = useMyAppointments();
  const reviews = useQuery({ queryKey: keys.myReviews, queryFn: getMyReviews });
  const [message, setMessage] = useState('');

  // GET /Appointments does not say whether a visit was reviewed; the reviews list does.
  const reviewed = new Set((reviews.data ?? []).map((r) => r.appointmentId));

  return (
    <>
      <h2>История</h2>
      <Notice message={message} onClose={() => setMessage('')} />
      <QueryState query={appointments}>
        {(data) => {
          const past = data.filter((a) => !isUpcoming(a)).sort(byStartDesc);
          if (!past.length) return <p className="muted empty">Здесь появятся прошедшие и отменённые записи.</p>;
          return (
            <div className="stack">
              {past.map((a) => (
                <AppointmentCard key={a.id} appointment={a}>
                  {a.status === 'completed' && reviews.isSuccess && !reviewed.has(a.id) && (
                    <ReviewForm appointment={a} onDone={() => setMessage('Спасибо! Отзыв отправлен на модерацию.')} />
                  )}
                  {reviewed.has(a.id) && <p className="muted small">Отзыв оставлен.</p>}
                </AppointmentCard>
              ))}
            </div>
          );
        }}
      </QueryState>
    </>
  );
}
