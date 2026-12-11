import { useQuery } from '@tanstack/react-query';
import { getAllReviews, getGroomers, getLeaveRequests, getTimeOffs, getUsers } from '@/api/endpoints';
import { keys as publicKeys } from '@/api/hooks';

export const adminKeys = {
  groomers: ['admin', 'groomers'],
  appointments: ['admin', 'appointments'],
  reviews: ['admin', 'reviews'],
  users: ['admin', 'users'],
  leaveRequests: ['admin', 'leave-requests'],
  schedule: (groomerId) => ['admin', 'schedule', String(groomerId)],
  timeOffs: ['time-offs'],
};

/** Everything that shows groomers: the admin list and the public catalog. */
export const groomerKeys = [adminKeys.groomers, publicKeys.groomers];

// With an admin token GET /Groomers returns the full rows, inactive groomers included.
export const useAdminGroomers = () => useQuery({ queryKey: adminKeys.groomers, queryFn: getGroomers });
export const useUsers = () => useQuery({ queryKey: adminKeys.users, queryFn: getUsers });
export const useAllReviews = () => useQuery({ queryKey: adminKeys.reviews, queryFn: getAllReviews });
export const useLeaveRequests = () => useQuery({ queryKey: adminKeys.leaveRequests, queryFn: getLeaveRequests });
export const useTimeOffs = () => useQuery({ queryKey: adminKeys.timeOffs, queryFn: getTimeOffs });
