import { addDays, datePart, formatMinutes, fromDateKey, minutesOf, startOfWeek, timePart, toDateKey } from './dates';

/** Calendar grid of a month: Monday-first cells (null outside the month) and the Mondays to load. */
export function monthGrid(monthKey) {
  const first = fromDateKey(monthKey);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((daysInMonth + offset) / 7) * 7 }, (_, i) => {
    const day = i - offset + 1;
    return day >= 1 && day <= daysInMonth ? toDateKey(new Date(first.getFullYear(), first.getMonth(), day)) : null;
  });
  const firstMonday = startOfWeek(toDateKey(first));
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => addDays(firstMonday, i * 7));
  return { cells, weeks };
}

export const monthKeyOf = (date) => `${toDateKey(date).slice(0, 7)}-01`;

export function shiftMonth(monthKey, delta) {
  const date = fromDateKey(monthKey);
  return monthKeyOf(new Date(date.getFullYear(), date.getMonth() + delta, 1));
}

/** Part of a datetime interval that falls on `day`, in minutes from midnight. */

/** Part of a datetime interval that falls on `day`, in minutes from midnight. */
export function clipToDay(start, end, day) {
  const startDate = datePart(start);
  const endDate = datePart(end);

  // Absence does not intersect the selected day.
  if (endDate < day || startDate > day) {
    return null;
  }

  const from = startDate < day ? 0 : minutesOf(timePart(start));
  const to = endDate > day ? 24 * 60 : minutesOf(timePart(end));

  return from < to ? [from, to] : null;
}


/**
 * Working hours of one day: shift intervals minus absences.
 * shifts: [{ startTime: "09:00", endTime: "18:00" }], absences: [{ startDatetime, endDatetime }]
 */
export function workingIntervals(day, shifts = [], absences = []) {
  let intervals = shifts.map((s) => [minutesOf(s.startTime), minutesOf(s.endTime)]);
  for (const absence of absences) {
    const off = clipToDay(absence.startDatetime, absence.endDatetime, day);
    if (!off) continue;
    intervals = intervals.flatMap(([from, to]) =>
      off[1] <= from || off[0] >= to
        ? [[from, to]]
        : [
            [from, off[0]],
            [off[1], to],
          ].filter(([a, b]) => a < b),
    );
  }
  return intervals.sort((a, b) => a[0] - b[0]).map(([from, to]) => `${formatMinutes(from)}–${formatMinutes(to)}`);
}

const SHOWN_STATUSES = new Set(['booked', 'completed']);

/** Appointments worth showing in a calendar: no cancelled or no-show visits. */
export const calendarAppointments = (appointments = []) =>
  appointments
    .filter((a) => SHOWN_STATUSES.has(a.status))
    .sort((a, b) => String(a.startDatetime).localeCompare(String(b.startDatetime)));
