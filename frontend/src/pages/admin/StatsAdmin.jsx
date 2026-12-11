import { useQuery } from '@tanstack/react-query';
import { getAllAppointments } from '@/api/endpoints';
import { PageHeader } from '@/layouts/PanelLayout';
import { ErrorMessage, Spinner } from '@/ui/QueryState';
import { adminKeys, useAdminGroomers, useAllReviews } from './data';
import { buildStatistics } from './stats';

export function StatsAdmin() {
  const groomers = useAdminGroomers();
  const reviews = useAllReviews();
  const appointments = useQuery({
    queryKey: [...adminKeys.appointments, { status: 'completed' }],
    queryFn: ({ signal }) => getAllAppointments({ status: 'completed' }, { signal }),
  });

  const queries = [groomers, reviews, appointments];
  const failed = queries.find((q) => q.isError);
  if (failed) return <ErrorMessage error={failed.error} onRetry={failed.refetch} />;
  if (queries.some((q) => q.isPending)) return <Spinner label="Считаем…" />;

  const stats = buildStatistics(groomers.data, appointments.data, reviews.data);
  const maxDay = Math.max(1, ...stats.weekdays.map((d) => d.count));

  return (
    <>
      <PageHeader title="Статистика" description="За всё время. Визиты — завершённые записи, рейтинг — по опубликованным отзывам." />

      <div className="stat-tiles">
        <div className="card stat-tile">
          <span>Визиты</span>
          <strong>{stats.visits}</strong>
        </div>
        <div className="card stat-tile">
          <span>Самый загруженный день</span>
          <strong>{stats.busiestDay.count ? stats.busiestDay.name : '—'}</strong>
        </div>
        <div className="card stat-tile">
          <span>Опубликованные отзывы</span>
          <strong>{stats.publishedReviews}</strong>
        </div>
      </div>

      <h2>Мастера</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Мастер</th>
              <th className="num">Визиты</th>
              <th className="num">Рейтинг</th>
              <th>Самый загруженный день</th>
            </tr>
          </thead>
          <tbody>
            {stats.groomers.map((g) => (
              <tr key={g.id}>
                <td>{g.name}</td>
                <td className="num">{g.visits}</td>
                <td className="num">{g.rating == null ? '—' : `${g.rating.toFixed(1)} (${g.reviews})`}</td>
                <td>{g.busiestDay.count ? g.busiestDay.name : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Визиты по дням недели</h2>
      <div className="bars">
        {stats.weekdays.map((d) => (
          <div key={d.name} className="bar-row">
            <span>{d.name}</span>
            <div className="bar-track">
              <i style={{ width: `${(d.count / maxDay) * 100}%` }} />
            </div>
            <b>{d.count}</b>
          </div>
        ))}
      </div>
    </>
  );
}
