import { Suspense } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '@/auth/context';
import { Button } from '@/ui/Button';
import { Logo } from '@/ui/brand';
import { Spinner } from '@/ui/QueryState';

/** Shell of the admin panel and the groomer cabinet. */
export function PanelLayout({ caption, links, actions, children }) {
  const { user, signOut } = useAuth();

  return (
    <div className="panel-shell">
      <header className="panel-header">
        <div className="panel-header-top">
          <Logo caption={false} />
          <span className="panel-caption">{caption}</span>
          <div className="panel-user">
            {actions}
            <span className="panel-user-name">{user?.name}</span>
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
      </header>
      <main className="panel-main">
        <Suspense fallback={<Spinner />}>{children}</Suspense>
      </main>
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
