const tone = {
  booked: 'info',
  confirmed: 'info',
  pending: 'warning',
  completed: 'success',
  approved: 'success',
  active: 'success',
  cancelled: 'neutral',
  rejected: 'danger',
  no_show: 'danger',
  banned: 'danger',
  inactive: 'neutral',
};

/** labels: one of the maps from lib/statuses.js, or a custom { value: text } map. */
export function StatusBadge({ value, labels }) {
  return <span className={`badge badge-${tone[value] ?? 'neutral'}`}>{labels[value] ?? value ?? '—'}</span>;
}
