import { useQuery } from '@tanstack/react-query';
import { getGroomerReviews } from '@/api/endpoints';
import { RatingSummary, ReviewCard } from '@/features/catalog/components';
import { PageHeader } from '@/layouts/PanelLayout';
import { ratingSummary } from '@/lib/ratings';
import { QueryState } from '@/ui/QueryState';

export function GroomerReviewsPage() {
  const reviews = useQuery({ queryKey: ['groomer-reviews'], queryFn: getGroomerReviews });

  return (
    <>
      <PageHeader title="Отзывы" description="Опубликованные отзывы клиентов о вашей работе.">
        <RatingSummary rating={ratingSummary(reviews.data)} />
      </PageHeader>
      <QueryState query={reviews} empty="Отзывов пока нет.">
        {(rows) => (
          <div className="grid grid-2">
            {rows.map((review) => (
              <ReviewCard key={review.id} review={review} showGroomer={false} />
            ))}
          </div>
        )}
      </QueryState>
    </>
  );
}
