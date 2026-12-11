import { useQuery } from '@tanstack/react-query';
import { getMyAppointments } from '@/api/endpoints';
import { keys } from '@/api/hooks';
import { parseLocal } from '@/lib/dates';
import { isActiveAppointment } from '@/lib/statuses';

export const useMyAppointments = () => useQuery({ queryKey: keys.myAppointments, queryFn: getMyAppointments });

/** Booked/confirmed and not started yet. Everything else belongs to the history. */
export const isUpcoming = (a, now = new Date()) => isActiveAppointment(a) && parseLocal(a.startDatetime) > now;

export const byStartAsc = (a, b) => String(a.startDatetime).localeCompare(String(b.startDatetime));
export const byStartDesc = (a, b) => -byStartAsc(a, b);
