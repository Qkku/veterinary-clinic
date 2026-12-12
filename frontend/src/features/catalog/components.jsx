import { useState } from 'react';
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
      {groomer.experienceYears != null && <p className="small">Стаж: {formatYears(groomer.experienceYears)}</p>}
      <ButtonLink to={`/booking?groomer=${groomer.id}`} variant="secondary" className="full">
        Выбрать время
      </ButtonLink>
    </article>
  );
}

export function ReviewPhoto({ imageUrl }) {
  if (!imageUrl) return null;
  return (
    <a href={assetUrl(imageUrl)} target="_blank" rel="noreferrer" className="review-photo-link">
      <img src={assetUrl(imageUrl)} alt="Фотография к отзыву" className="review-photo" loading="lazy" />
    </a>
  );
}

export function ReviewCard({ review, showGroomer = true }) {
  const hasPhoto = Boolean(review.imageUrl);
  return (
    <article className={`card review-card${hasPhoto ? ' review-card-with-photo' : ''}`}>
      {hasPhoto && <ReviewPhoto imageUrl={review.imageUrl} />}
      <div className="review-card-content">
        <PawRating value={review.rating} />
        {review.text && <p className="review-text">{review.text}</p>}
        <footer className="small muted">
          {review.userName}
          {showGroomer && review.groomerName && <> · мастер {review.groomerName}</>}
          {review.createdAt && <> · {formatUtcDay(review.createdAt)}</>}
        </footer>
      </div>
    </article>
  );
}

export function ReviewSlider({ reviews, showGroomer = true }) {
  const [page, setPage] = useState(0);
  if (!reviews?.length) return null;

  // Фотоотзыв занимает отдельную страницу; обычные отзывы группируются по два.
  const pages = [];
  for (let i = 0; i < reviews.length;) {
    if (reviews[i].imageUrl) {
      pages.push([reviews[i]]);
      i += 1;
    } else {
      const group = [reviews[i]];
      i += 1;
      if (i < reviews.length && !reviews[i].imageUrl) {
        group.push(reviews[i]);
        i += 1;
      }
      pages.push(group);
    }
  }

  const currentPage = Math.min(page, pages.length - 1);
  const current = pages[currentPage];

  return (
    <div className="review-slider">
      <div className={`review-slider-track${current.some((review) => review.imageUrl) ? ' has-photo' : ''}`}>
        {current.map((review) => (
          <ReviewCard key={review.id} review={review} showGroomer={showGroomer} />
        ))}
      </div>
      {pages.length > 1 && (
        <div className="review-slider-controls">
          <button type="button" onClick={() => setPage((p) => (p - 1 + pages.length) % pages.length)} aria-label="Предыдущие отзывы">←</button>
          <span>{currentPage + 1} / {pages.length}</span>
          <button type="button" onClick={() => setPage((p) => (p + 1) % pages.length)} aria-label="Следующие отзывы">→</button>
        </div>
      )}
    </div>
  );
}
