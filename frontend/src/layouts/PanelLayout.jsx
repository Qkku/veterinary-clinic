import { Suspense, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '@/auth/context';
import { Button } from '@/ui/Button';
import { Logo } from '@/ui/brand';
import { Modal } from '@/ui/Modal';
import { assetUrl } from '@/config';
import { Spinner } from '@/ui/QueryState';

/** Shell of the admin panel and the groomer cabinet. */
export function PanelLayout({ caption, links, actions, children }) {
  const { user, role, signOut } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="panel-shell">
      <header className="panel-header">
        <div className="panel-header-top">
          <Logo caption={false} />
          <span className="panel-caption">{caption}</span>
          <div className="panel-user">
            {actions}
            {role === 'admin' ? <button type="button" className="panel-avatar" aria-label="Профиль администратора" onClick={() => setProfileOpen(true)}>{user?.imageUrl ? <img src={assetUrl(user.imageUrl)} alt="" /> : (user?.name || 'А').split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase()}</button> : <span className="panel-user-name">{user?.name}</span>}
            <Link to="/" className="link-button">
              На сайт
            </Link>
            <Button variant="ghost" size="sm" onClick={() => signOut()}>
              Выйти
            </Button>
          </div>
        </div>
        <nav className="panel-nav" aria-label={caption}>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="winter-garland" aria-hidden="true">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ "--bulb": ["#e6a3b8", "#e8c56d", "#8abfba", "#a99be7"][i % 4] }} />)}</div>
      </header>
      <main className="panel-main">
        <Suspense fallback={<Spinner />}>{children}</Suspense>
      </main>
      {profileOpen && role === 'admin' && <Modal title="Профиль администратора" onClose={() => setProfileOpen(false)}><dl className="facts">{[['Имя', user?.name], ['Email (не изменяется)', user?.email], ['Телефон', user?.phone], ['Роль', 'Администратор']].map(([label, value]) => <div className="facts-row" key={label}><dt>{label}</dt><dd>{value || 'Не указано'}</dd></div>)}</dl></Modal>}
    </div>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}
