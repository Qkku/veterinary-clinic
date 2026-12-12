import { useLocation } from 'react-router-dom';
import { formatDay } from '@/lib/dates';
import { ButtonLink } from '@/ui/Button';

export function BookingSuccessPage() {
  const booking = useLocation().state;

  return (
    <div className="container page narrow center">
      <h1>Вы записаны</h1>
      {booking?.date ? (
        <p className="lead">
          {booking.service} · {formatDay(booking.date)}, {booking.time}
          {booking.groomer && <> · мастер {booking.groomer}</>}
          {booking.pet && <> · {booking.pet}</>}
        </p>
      ) : (
        <p className="lead">Запись создана.</p>
      )}
      <p className="muted">Если планы изменятся, отменить запись можно в личном кабинете.</p>
      <div className="actions actions-center">
        <ButtonLink to="/account/appointments">Мои записи</ButtonLink>
        <ButtonLink to="/" variant="secondary">
          На главную
        </ButtonLink>
      </div>
    </div>
  );
}
