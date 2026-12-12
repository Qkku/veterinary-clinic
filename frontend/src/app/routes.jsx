import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { roles } from '@/api/endpoints';
import { RequireRole } from '@/auth/RequireRole';
import { Spinner } from '@/ui/QueryState';
import { SiteLayout } from '@/layouts/SiteLayout';
import { HomePage } from '@/pages/public/HomePage';
import { ServicesPage } from '@/pages/public/ServicesPage';
import { GroomersPage } from '@/pages/public/GroomersPage';
import { GroomerPage } from '@/pages/public/GroomerPage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { ConfirmEmailPage } from '@/pages/auth/ConfirmEmailPage';
import { ActivateGroomerPage } from '@/pages/auth/ActivateGroomerPage';
import { BookingPage } from '@/pages/booking/BookingPage';
import { BookingSuccessPage } from '@/pages/booking/BookingSuccessPage';
import { AccountLayout } from '@/pages/account/AccountLayout';
import { ProfileTab } from '@/pages/account/ProfileTab';
import { PetsTab } from '@/pages/account/PetsTab';
import { AppointmentsTab } from '@/pages/account/AppointmentsTab';
import { HistoryTab } from '@/pages/account/HistoryTab';
import { ReviewsTab } from '@/pages/account/ReviewsTab';

// Staff areas are separate bundles: site visitors never download them.
const AdminArea = lazy(() => import('@/pages/admin/AdminArea'));
const GroomerArea = lazy(() => import('@/pages/groomer/GroomerArea'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="groomers" element={<GroomersPage />} />
            <Route path="groomers/:id" element={<GroomerPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="confirm-email" element={<ConfirmEmailPage />} />
            <Route path="verify-email" element={<ConfirmEmailPage />} />
            <Route path="activate-groomer" element={<ActivateGroomerPage />} />

            <Route element={<RequireRole roles={[roles.client]} />}>
              <Route path="booking" element={<BookingPage />} />
              <Route path="booking/success" element={<BookingSuccessPage />} />
              <Route path="account" element={<AccountLayout />}>
                <Route index element={<ProfileTab />} />
                <Route path="edit" element={<ProfileTab editingPage />} />
                <Route path="pets" element={<PetsTab />} />
                <Route path="appointments" element={<AppointmentsTab />} />
                <Route path="history" element={<HistoryTab />} />
                <Route path="reviews" element={<ReviewsTab />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route element={<RequireRole roles={[roles.admin]} />}>
            <Route path="admin/*" element={<AdminArea />} />
          </Route>
          <Route element={<RequireRole roles={[roles.groomer]} />}>
            <Route path="groomer/*" element={<GroomerArea />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
