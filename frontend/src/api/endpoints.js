// One function per backend endpoint. Components never build URLs themselves.
import { api, ApiError } from './client';

/* ---------- Auth ---------- */

export const roles = { client: 'client', admin: 'admin', groomer: 'groomer' };

/**
 * Customers/admins and groomers live in different tables with separate login endpoints.
 * The user form has one email field, so a 401 from the user login falls through to the
 * groomer login. Any other error (unconfirmed email, ban) is final.
 */
export async function login(credentials) {
  try {
    const data = await api.post('Auth/login', credentials);
    return {
      token: data.token,
      expiresAt: data.expiresAt,
      role: data.user.isAdmin ? roles.admin : roles.client,
    };
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
  }
  const data = await api.post('Auth/groomer-login', credentials);
  return { token: data.token, expiresAt: data.expiresAt, role: roles.groomer };
}

export const fetchProfile = (role, signal) =>
  api.get(role === roles.groomer ? 'GroomerCabinet/me' : 'Auth/me', { signal });

export const register = (dto) => api.post('Users/register', dto);
export const confirmEmail = (token) => api.post('Users/confirm-email', { token });
export const resendConfirmation = (email) => api.post('Users/resend-confirmation', { email });
export const activateGroomer = (token, password) => api.post('Groomers/activate', { token, password });

/* ---------- Public catalog ---------- */

export const getServices = ({ signal } = {}) => api.get('Services', { signal });
export const getGroomers = ({ signal } = {}) => api.get('Groomers', { signal });
export const getGroomer = (id, { signal } = {}) => api.get(`Groomers/${id}`, { signal });
export const getPortfolio = (groomerId, { signal } = {}) => api.get(`GroomerPortfolio/${groomerId}`, { signal });
export const getPublicReviews = ({ signal } = {}) => api.get('Reviews/public', { signal });

/** -> [{ time: "10:00", groomers: [{ id, name }] }] */
export async function getAvailableSlots({ date, serviceId, groomerId }, { signal } = {}) {
  const data = await api.get('Schedule/available', { query: { date, serviceId, groomerId }, signal });
  return data.slots;
}

/* ---------- Images ---------- */

/** category: users | pets | groomers | services | portfolio */
export function uploadImage(category, id, file) {
  const form = new FormData();
  form.append('file', file);
  return api.post(`Images/${category}/${id}`, form);
}

/* ---------- Notifications (customer and groomer) ---------- */

export const getNotifications = ({ signal } = {}) => api.get('Notifications', { signal });
export const markNotificationRead = (id) => api.put(`Notifications/${id}/read`);
export const markAllNotificationsRead = () => api.put('Notifications/read-all');

/* ---------- Customer ---------- */

export const getMyPets = ({ signal } = {}) => api.get('Pets', { signal });
export const createPet = (pet) => api.post('Pets', pet);
export const updatePet = (id, pet) => api.put(`Pets/${id}`, pet);
export const deletePet = (id) => api.delete(`Pets/${id}`);

export const getMyAppointments = ({ signal } = {}) => api.get('Appointments', { signal });
export const createAppointment = (dto) => api.post('Appointments', dto);
export const cancelMyAppointment = (id) => api.delete(`Appointments/${id}`);

export const getMyReviews = ({ signal } = {}) => api.get('Reviews', { signal });
export const createReview = (dto) => api.post('Reviews', dto);
export const deleteReview = (id) => api.delete(`Reviews/${id}`);

/* ---------- Groomer ---------- */

/** Week (Monday..Sunday) that contains `date`: { weekStart, weekEnd, days: [...] } */
export const getGroomerWeek = (date, { signal } = {}) =>
  api.get('GroomerCabinet/schedule', { query: { date }, signal });
export const getGroomerReviews = ({ signal } = {}) => api.get('GroomerCabinet/reviews', { signal });
export const getMyLeaveRequests = ({ signal } = {}) => api.get('LeaveRequests/my', { signal });
export const createLeaveRequest = (dto) => api.post('LeaveRequests', dto);

/* ---------- Admin ---------- */

export const createService = (dto) => api.post('Services', dto);
export const updateService = (id, dto) => api.put(`Services/${id}`, dto);
export const deleteService = (id) => api.delete(`Services/${id}`);

export const createGroomer = (dto) => api.post('Groomers', dto);
export const updateGroomer = (id, dto) => api.put(`Groomers/${id}`, dto);
export const deleteGroomer = (id) => api.delete(`Groomers/${id}`);
export const deletePortfolioPhoto = (photoId) => api.delete(`GroomerPortfolio/${photoId}`);

export const getGroomerSchedule = (groomerId, { signal } = {}) =>
  api.get(`AdminGroomerSchedules/${groomerId}`, { signal });
export const setGroomerSchedule = (groomerId, dto) => api.put(`AdminGroomerSchedules/${groomerId}`, dto);

export const getTimeOffs = ({ signal } = {}) => api.get('GroomerTimeOff', { signal });
export const createTimeOff = (dto) => api.post('GroomerTimeOff', dto);
export const deleteTimeOff = (id) => api.delete(`GroomerTimeOff/${id}`);

/** filters: dateFrom, dateTo, groomerId, userId, status, search */
export const getAllAppointments = (filters, { signal } = {}) =>
  api.get('Appointments/all', { query: filters, signal });
export const setAppointmentStatus = (id, status) => api.put(`Appointments/${id}/status`, { status });

export const getAllReviews = ({ signal } = {}) => api.get('Reviews/all', { signal });
export const moderateReview = (id, status) => api.patch(`Reviews/${id}/moderate`, { status });

export const getUsers = ({ signal } = {}) => api.get('Users', { signal });
export const banUser = (id) => api.put(`Users/${id}/ban`);
export const unbanUser = (id) => api.put(`Users/${id}/unban`);

export const getLeaveRequests = ({ signal } = {}) => api.get('LeaveRequests', { signal });
export const decideLeaveRequest = (id, status) => api.patch(`LeaveRequests/${id}/decision`, { status });
