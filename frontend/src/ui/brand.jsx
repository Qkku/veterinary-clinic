import { Link } from 'react-router-dom';
import { assetUrl } from '@/config';
import { initials } from '@/lib/format';

export function Logo({ to = '/', caption = true }) {
  return (
    <Link to={to} className="logo" aria-label="Шерстюга — на главную">
      <span className="logo-word">
        Шерст
        <span className="logo-accent">
          ю
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 21C10 19 2 13.5 2 7.8 2 2.5 8.4 1 12 5.5 15.6 1 22 2.5 22 7.8 22 13.5 14 19 12 21Z" />
          </svg>
        </span>
        га
      </span>
      {caption && <small>груминг-салон</small>}
    </Link>
  );
}

/** Photo with an initials fallback. */
export function Portrait({ name, imageUrl, className = '' }) {
  return (
    <div className={`portrait ${className}`}>
      {imageUrl ? <img src={assetUrl(imageUrl)} alt={name} loading="lazy" /> : <span aria-hidden="true">{initials(name)}</span>}
    </div>
  );
}
