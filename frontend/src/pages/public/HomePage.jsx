import { Link } from 'react-router-dom';
import { isActive, usePublicReviews, useServices } from '@/api/hooks';
import { HeroSlider } from '@/features/catalog/HeroSlider';
import { ReviewCard, ServiceCard } from '@/features/catalog/components';
import { ButtonLink } from '@/ui/Button';
import { QueryState } from '@/ui/QueryState';

export function HomePage() {
  const services = useServices();
  const reviews = usePublicReviews();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1>
              Аккуратная стрижка без стресса для питомца
            </h1>
            <p className="lead">
              Стрижём, купаем и вычёсываем собак и кошек. Выберите услугу, мастера и свободное время — запись
              займёт пару минут.
            </p>
            <div className="actions">
              <ButtonLink to="/booking">Записаться онлайн</ButtonLink>
              <ButtonLink to="/services" variant="secondary">
                Услуги и цены
              </ButtonLink>
            </div>
          </div>
          <HeroSlider />
        </div>
      </section>

      <section className="container section">
        <div className="section-header">
          <h2>Услуги</h2>
          <Link to="/services" className="link-button">
            Все услуги
          </Link>
        </div>
        <QueryState query={services} empty="Услуги скоро появятся.">
          {(data) => (
            <div className="grid grid-3">
              {data
                .filter(isActive)
                .slice(0, 3)
                .map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
            </div>
          )}
        </QueryState>
      </section>

      <section className="cta">
        <div className="container">
          <h2>Есть любимый мастер?</h2>
          <p className="lead">Откройте его портфолио и выберите свободный день в его графике.</p>
          <ButtonLink to="/groomers">Выбрать мастера</ButtonLink>
        </div>
      </section>

      <section className="container section">
        <h2>Отзывы клиентов</h2>
        <QueryState query={reviews} empty="Отзывов пока нет.">
          {(data) => (
            <div className="grid grid-3">
              {data.slice(0, 6).map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          )}
        </QueryState>
      </section>
    </>
  );
}
