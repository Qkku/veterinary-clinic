import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { keys, usePublicReviews } from '@/api/hooks';
import { getGroomer } from '@/api/endpoints';
import { RatingSummary, ReviewCard } from '@/features/catalog/components';
import { ratingsByGroomer } from '@/lib/ratings';
import { PortfolioGallery } from '@/features/catalog/PortfolioGallery';
import { formatYears } from '@/lib/format';
import { ButtonLink } from '@/ui/Button';
import { Portrait } from '@/ui/brand';
import { QueryState } from '@/ui/QueryState';

export function GroomerPage() {
  const { id } = useParams();
  const groomer = useQuery({ queryKey: keys.groomer(id), queryFn: ({ signal }) => getGroomer(id, { signal }) });
  const reviews = usePublicReviews();
  const own = (reviews.data ?? []).filter((r) => String(r.groomerId) === id);

  return (
    <div className="container page">
      <Link to="/groomers" className="link-button">
        ← Все мастера
      </Link>
      <QueryState query={groomer}>
        {(g) => (
          <>
            <section className="groomer-profile">
              <Portrait name={g.name} imageUrl={g.imageUrl} className="portrait-large" />
              <div>
                <h1>{g.name}</h1>
                <p className="lead">{g.specialization || 'Грумер'}</p>
                <RatingSummary rating={ratingsByGroomer(own).get(id)} />
                <dl className="facts">
                  {g.experienceYears != null && (
                    <>
                      <dt>Опыт</dt>
                      <dd>{formatYears(g.experienceYears)}</dd>
                    </>
                  )}
                  {g.education && (
                    <>
                      <dt>Образование</dt>
                      <dd>{g.education}</dd>
                    </>
                  )}
                </dl>
                <ButtonLink to={`/booking?groomer=${g.id}`}>Выбрать время</ButtonLink>
              </div>
            </section>

            <section className="section-tight">
              <h2>Работы</h2>
              <PortfolioGallery groomerId={g.id} />
            </section>

            {own.length > 0 && (
              <section className="section-tight">
                <h2>Отзывы</h2>
                <div className="grid grid-3">
                  {own.map((review) => (
                    <ReviewCard key={review.id} review={review} showGroomer={false} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </QueryState>
    </div>
  );
}
