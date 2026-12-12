import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/context';
import { Button } from '@/ui/Button';

const tabs = [
  { to: '/account', label: 'Профиль', end: true },
  { to: '/account/pets', label: 'Питомцы' },
  { to: '/account/appointments', label: 'Записи' },
  { to: '/account/history', label: 'История' },
  { to: '/account/reviews', label: 'Отзывы' },
];

export function AccountLayout() {
  const { user, signOut } = useAuth();

  return (
    <div className="container page">
      <h1>Личный кабинет</h1>
      <div className="account-layout">
        <nav className="card side-nav" aria-label="Разделы кабинета">
          {tabs.map((tab) => (
            <NavLink key={tab.to} to={tab.to} end={tab.end}>
              {tab.label}
            </NavLink>
          ))}
          <Button variant="ghost" size="sm" onClick={() => signOut()}>
            Выйти
          </Button>
        </nav>
        <section className="card account-content" aria-label={user?.name}>
          <Outlet />
        </section>
      </div>
    </div>
  );
}
