import { Navigate, Route, Routes } from 'react-router-dom';
import { PanelLayout } from '@/layouts/PanelLayout';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { AppointmentsAdmin } from './AppointmentsAdmin';
import { ClientsAdmin } from './ClientsAdmin';
import { GroomersAdmin } from './GroomersAdmin';
import { LeaveRequestsAdmin } from './LeaveRequestsAdmin';
import { ReviewsAdmin } from './ReviewsAdmin';
import { ScheduleAdmin } from './ScheduleAdmin';
import { ServicesAdmin } from './ServicesAdmin';
import { StatsAdmin } from './StatsAdmin';
import { useAllReviews, useLeaveRequests } from './data';

function useLinks() {
  const reviews = useAllReviews();
  const leaves = useLeaveRequests();
  const pendingReviews = reviews.data?.filter((r) => r.status === 'pending').length;
  const pendingLeaves = leaves.data?.filter((r) => r.status === 'pending').length;
  const withCount = (label, count) => (count ? `${label} · ${count}` : label);

  return [
    { to: '/admin/appointments', label: 'Записи' },
    { to: '/admin/schedule', label: 'Расписание' },
    { to: '/admin/groomers', label: 'Мастера' },
    { to: '/admin/services', label: 'Услуги' },
    { to: '/admin/leave', label: withCount('Отпуска', pendingLeaves) },
    { to: '/admin/reviews', label: withCount('Отзывы', pendingReviews) },
    { to: '/admin/clients', label: 'Клиенты' },
    { to: '/admin/stats', label: 'Статистика' },
  ];
}

export default function AdminArea() {
  return (
    <PanelLayout caption="Администратор" links={useLinks()}>
      <Routes>
        <Route index element={<Navigate to="appointments" replace />} />
        <Route path="appointments" element={<AppointmentsAdmin />} />
        <Route path="schedule" element={<ScheduleAdmin />} />
        <Route path="groomers" element={<GroomersAdmin />} />
        <Route path="services" element={<ServicesAdmin />} />
        <Route path="leave" element={<LeaveRequestsAdmin />} />
        <Route path="reviews" element={<ReviewsAdmin />} />
        <Route path="clients" element={<ClientsAdmin />} />
        <Route path="stats" element={<StatsAdmin />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </PanelLayout>
  );
}
