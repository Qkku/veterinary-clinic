import { Link } from 'react-router-dom';
import { assetUrl } from '@/config';
import { formatUtcDay } from '@/lib/dates';
import { formatRub, formatYears } from '@/lib/format';
import { ButtonLink } from '@/ui/Button';
import { Portrait } from '@/ui/brand';
import { PawRating } from '@/ui/Paws';

export function RatingSummary({ rating }) {
  if (!rating) return <span className="muted small">Пока нет оценок</span>;
  return (
    <span className="rating-summary">
      <PawRating value={rating.average} />
      <strong>{rating.average.toFixed(1).replace('.', ',')}</strong>
      <span className="muted">({rating.count})</span>
    </span>
  );
}

export function ServiceCard({ service }) {
  return (
    <article className="card service-card">
      <div className="service-photo">
        {service.imageUrl ? <img src={assetUrl(service.imageUrl)} alt="" loading="lazy" /> : <span aria-hidden="true">✂</span>}
      </div>
      <p className="service-duration">{service.durationMinutes} мин</p>
      <h3>{service.name}</h3>
      {service.description && <p className="muted">{service.description}</p>}
      <div className="service-footer">
        <strong>{formatRub(service.price)}</strong>
        <ButtonLink to={`/booking?service=${service.id}`} variant="secondary" size="sm">
          Записаться
        </ButtonLink>
      </div>
    </article>
  );
}

export function GroomerCard({ groomer, rating }) {
  return (
    <article className="card groomer-card">
      <Link to={`/groomers/${groomer.id}`} className="groomer-card-photo" aria-label={`Портфолио: ${groomer.name}`}>
        <Portrait name={groomer.name} imageUrl={groomer.imageUrl} />
      </Link>
      <h3>
        <Link to={`/groomers/${groomer.id}`}>{groomer.name}</Link>
      </h3>
      <p className="muted">{groomer.specialization || 'Грумер'}</p>
      <RatingSummary rating={rating} />
      {groomer.experienceYears != null && <p className="small">Опыт: {formatYears(groomer.experienceYears)}</p>}
      <ButtonLink to={`/booking?groomer=${groomer.id}`} variant="secondary" className="full">
        Выбрать время
      </ButtonLink>
    </article>
  );
}

export function ReviewCard({ review, showGroomer = true }) {
  return (
    <article className="card review-card">
      <PawRating value={review.rating} />
      {review.text && <p className="review-text">{review.text}</p>}
      <footer className="small muted">
        {review.userName}
        {showGroomer && review.groomerName && <> · мастер {review.groomerName}</>}
        {review.createdAt && <> · {formatUtcDay(review.createdAt)}</>}
      </footer>
    </article>
  );
}
