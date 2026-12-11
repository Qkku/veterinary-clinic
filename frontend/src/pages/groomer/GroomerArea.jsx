import { Route, Routes } from 'react-router-dom';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { PanelLayout } from '@/layouts/PanelLayout';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { LeavePage } from './LeavePage';
import { GroomerProfilePage } from './GroomerProfilePage';
import { GroomerReviewsPage } from './GroomerReviewsPage';
import { MonthSchedulePage } from './MonthSchedulePage';

const links = [
  { to: '/groomer', label: 'Расписание', end: true },
  { to: '/groomer/leave', label: 'Отпуск' },
  { to: '/groomer/reviews', label: 'Отзывы' },
  { to: '/groomer/profile', label: 'Профиль' },
];

export default function GroomerArea() {
  return (
    <PanelLayout caption="Кабинет мастера" links={links} actions={<NotificationBell />}>
      <Routes>
        <Route index element={<MonthSchedulePage />} />
        <Route path="leave" element={<LeavePage />} />
        <Route path="reviews" element={<GroomerReviewsPage />} />
        <Route path="profile" element={<GroomerProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </PanelLayout>
  );
}
