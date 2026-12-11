import { PageHeader } from '@/layouts/PanelLayout';
import { QueryState } from '@/ui/QueryState';
import { useAdminGroomers } from './data';
import { WeekCalendar } from './WeekCalendar';

export function ScheduleAdmin() {
  const groomers = useAdminGroomers();
  return (
    <>
      <PageHeader title="Расписание" description="Смены, отсутствия и записи активных мастеров. График меняется в разделе «Мастера»." />
      <QueryState query={groomers} empty="Мастеров пока нет.">
        {(rows) => <WeekCalendar groomers={rows.filter((g) => g.isActive !== false)} />}
      </QueryState>
    </>
  );
}
