import { useAuth } from '@/auth/context';
import { PageHeader } from '@/layouts/PanelLayout';
import { formatYears } from '@/lib/format';

export function GroomerProfilePage() {
  const { user } = useAuth();
  const rows = [
    ['Имя', user.name],
    ['Email', user.email],
    ['Телефон', user.phone],
    ['Возраст', user.age != null && formatYears(user.age)],
    ['Специализация', user.specialization],
    ['Опыт', user.experienceYears != null && formatYears(user.experienceYears)],
    ['Образование', user.education],
  ];

  return (
    <>
      <PageHeader title="Профиль" description="Изменить данные может администратор салона." />
      <dl className="card facts">
        {rows.map(([label, value]) => (
          <div key={label} className="facts-row">
            <dt>{label}</dt>
            <dd>{value || 'не указано'}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
