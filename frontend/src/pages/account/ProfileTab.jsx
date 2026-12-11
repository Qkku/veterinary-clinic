import { useAuth } from '@/auth/context';
import { formatUtcDay } from '@/lib/dates';
import { ButtonLink } from '@/ui/Button';

export function ProfileTab() {
  const { user } = useAuth();

  return (
    <>
      <h2>Профиль</h2>
      <dl className="facts">
        <dt>Имя</dt>
        <dd>{user.name}</dd>
        <dt>Email</dt>
        <dd>{user.email}</dd>
        <dt>Телефон</dt>
        <dd>{user.phone || 'не указан'}</dd>
        {user.createdAt && (
          <>
            <dt>С нами с</dt>
            <dd>{formatUtcDay(user.createdAt)}</dd>
          </>
        )}
      </dl>
      <div className="actions">
        <ButtonLink to="/booking">Записаться</ButtonLink>
        <ButtonLink to="/account/pets" variant="secondary">
          Мои питомцы
        </ButtonLink>
      </div>
    </>
  );
}
