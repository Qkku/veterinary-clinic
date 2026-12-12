// The backend works in salon-local time and sends DateTime values without an offset
// ("2026-12-10T10:00:00"). Appointment and schedule values are local; created/updated
// stamps are written with DateTime.UtcNow, so those are parsed as UTC.

const pad = (n) => String(n).padStart(2, '0');

/** Date -> "YYYY-MM-DD" in local time. */
export function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const todayKey = () => toDateKey(new Date());

/** "YYYY-MM-DD" -> Date at local noon, which is safe from DST edges. */
export function fromDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key, days) {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** Same rule as .NET DateTime.AddMonths: the day is clamped to the last day of the month. */
export function addMonthsKey(key, months) {
  const date = fromDateKey(key);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return toDateKey(date);
}

/** Monday of the week that contains the given day. */
export function startOfWeek(key) {
  const date = fromDateKey(key);
  return addDays(key, -((date.getDay() + 6) % 7));
}

export const weekDays = (mondayKey) => Array.from({ length: 7 }, (_, i) => addDays(mondayKey, i));

/** ISO weekday used by the backend: 1 = Monday ... 7 = Sunday. */
export const isoWeekday = (key) => ((fromDateKey(key).getDay() + 6) % 7) + 1;

export const datePart = (value) => String(value ?? '').slice(0, 10);
export const timePart = (value) => String(value ?? '').slice(11, 16);

/** "HH:mm" or "HH:mm:ss" -> minutes since midnight. */
export function minutesOf(time) {
  const [h, m] = String(time).split(':').map(Number);
  return h * 60 + m;
}

export const formatMinutes = (total) => `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;

/** Local salon time without an offset -> Date. */
export const parseLocal = (value) => new Date(String(value).slice(0, 19));

/** UTC stamp without an offset -> Date. */
export function parseUtc(value) {
  const text = String(value);
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`);
}

const dayFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDayFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });
const dateTimeFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatDay = (key) => dayFormat.format(fromDateKey(datePart(key)));
export const formatShortDay = (key) => shortDayFormat.format(fromDateKey(datePart(key)));
export const formatLocalDateTime = (value) => (value ? dateTimeFormat.format(parseLocal(value)) : '—');
export const formatUtcDateTime = (value) => (value ? dateTimeFormat.format(parseUtc(value)) : '—');
export const formatUtcDay = (value) => (value ? dayFormat.format(parseUtc(value)) : '—');
