import { NavLink, Outlet } from 'react-router-dom';
import { roles } from '@/api/endpoints';
import { homePathFor, useAuth } from '@/auth/context';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { ButtonLink } from '@/ui/Button';
import { Logo } from '@/ui/brand';

function HeaderActions() {
  const { status, role } = useAuth();

  if (status === 'anonymous') {
    return (
      <>
        <ButtonLink to="/login" variant="ghost">
          Войти
        </ButtonLink>
        <ButtonLink to="/booking">Записаться</ButtonLink>
      </>
    );
  }
  if (role === roles.client) {
    return (
      <>
        <NotificationBell />
        <ButtonLink to="/account" variant="ghost">
          Кабинет
        </ButtonLink>
        <ButtonLink to="/booking">Записаться</ButtonLink>
      </>
    );
  }
  return (
    <ButtonLink to={homePathFor(role)} variant="secondary">
      {role === roles.admin ? 'Панель администратора' : 'Кабинет мастера'}
    </ButtonLink>
  );
}

export function SiteLayout() {
  return (
    <div className="site">
      <header className="site-header">
        <div className="container site-header-inner">
          <Logo />
          <nav className="site-nav" aria-label="Разделы сайта">
            <NavLink to="/services">Услуги</NavLink>
            <NavLink to="/groomers">Мастера</NavLink>
          </nav>
          <div className="site-header-actions">
            <HeaderActions />
          </div>
        </div>
        <div className="winter-garland" aria-hidden="true">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ "--bulb": ["#e6a3b8", "#e8c56d", "#8abfba", "#a99be7"][i % 4] }} />)}</div>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container site-footer-inner">
          <Logo />
          <p>Стрижка, купание и уход за шерстью собак и кошек. Запись онлайн.</p>
        </div>
      </footer>
    </div>
  );
}
