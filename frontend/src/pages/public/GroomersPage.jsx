import { isActive, useGroomers, usePublicReviews } from '@/api/hooks';
import { GroomerCard } from '@/features/catalog/components';
import { ratingsByGroomer } from '@/lib/ratings';
import { QueryState } from '@/ui/QueryState';

export function GroomersPage() {
  const groomers = useGroomers();
  const reviews = usePublicReviews();
  const ratings = ratingsByGroomer(reviews.data);

  return (
    <div className="container page">
      <h1>Мастера</h1>
      <p className="lead">Откройте карточку мастера, чтобы посмотреть его работы и отзывы.</p>
      <QueryState query={groomers} empty="Список мастеров пока пуст.">
        {(data) => (
          <div className="grid grid-3">
            {data.filter(isActive).map((groomer) => (
              <GroomerCard key={groomer.id} groomer={groomer} rating={ratings.get(String(groomer.id))} />
            ))}
          </div>
        )}
      </QueryState>
    </div>
  );
}
