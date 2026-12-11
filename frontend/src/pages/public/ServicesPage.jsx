import { isActive, useServices } from '@/api/hooks';
import { ServiceCard } from '@/features/catalog/components';
import { QueryState } from '@/ui/QueryState';

export function ServicesPage() {
  const services = useServices();

  return (
    <div className="container page">
      <h1>Услуги и цены</h1>
      <p className="lead">Длительность указана для одного питомца. Окончательную стоимость мастер уточнит на месте.</p>
      <QueryState query={services} empty="Услуги скоро появятся.">
        {(data) => (
          <div className="grid grid-3">
            {data.filter(isActive).map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </QueryState>
    </div>
  );
}
