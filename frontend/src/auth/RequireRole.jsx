import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Button } from '@/ui/Button';
import { Spinner } from '@/ui/QueryState';
import { homePathFor, useAuth } from './context';

/** Route guard: anonymous visitors go to /login, other roles go to their own home page. */
export function RequireRole({ roles }) {
  const { status, role, profileError, retryProfile, signOut } = useAuth();
  const location = useLocation();

  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (!roles.includes(role)) return <Navigate to={homePathFor(role)} replace />;
  if (status === 'loading') return <Spinner label="Проверяем аккаунт…" />;
  if (status === 'error') {
    return (
      <div className="container page narrow">
        <p className="alert alert-error" role="alert">
          Не удалось загрузить профиль: {profileError?.message}
        </p>
        <div className="actions">
          <Button onClick={() => retryProfile()}>Повторить</Button>
          <Button variant="ghost" onClick={() => signOut()}>
            Выйти
          </Button>
        </div>
      </div>
    );
  }
  return <Outlet />;
}
