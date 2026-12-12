import { datePart, isoWeekday } from '@/lib/dates';

export const WEEKDAY_NAMES = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];

function visitsByWeekday(appointments) {
  const counts = Array(7).fill(0);
  for (const a of appointments) counts[isoWeekday(datePart(a.startDatetime)) - 1] += 1;
  return WEEKDAY_NAMES.map((name, i) => ({ name, count: counts[i] }));
}

const busiest = (days) => days.reduce((best, day) => (day.count > best.count ? day : best), { name: '—', count: 0 });

/** Visits are completed appointments; ratings use published reviews only. */
export function buildStatistics(groomers, appointments, reviews) {
  const completed = appointments.filter((a) => a.status === 'completed');
  const published = reviews.filter((r) => r.status === 'approved');
  const weekdays = visitsByWeekday(completed);

  return {
    visits: completed.length,
    publishedReviews: published.length,
    weekdays,
    busiestDay: busiest(weekdays),
    groomers: groomers
      .map((g) => {
        const visits = completed.filter((a) => a.groomerId === g.id);
        const ratings = published.filter((r) => r.groomerId === g.id).map((r) => Number(r.rating));
        return {
          id: g.id,
          name: g.name,
          visits: visits.length,
          reviews: ratings.length,
          rating: ratings.length ? ratings.reduce((sum, n) => sum + n, 0) / ratings.length : null,
          busiestDay: busiest(visitsByWeekday(visits)),
        };
      })
      .sort((a, b) => b.visits - a.visits),
  };
}
