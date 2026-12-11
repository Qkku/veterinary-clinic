// Enum values match the MySQL schema (database/Dump*.sql).

export const appointmentStatus = {
  booked: 'Запланирована',
  confirmed: 'Подтверждена',
  completed: 'Завершена',
  cancelled: 'Отменена',
  no_show: 'Неявка',
};

export const reviewStatus = {
  pending: 'На модерации',
  approved: 'Опубликован',
  rejected: 'Отклонён',
};

export const leaveStatus = {
  pending: 'На рассмотрении',
  approved: 'Одобрена',
  rejected: 'Отклонена',
};

export const timeOffType = {
  vacation: 'Отпуск',
  sick_leave: 'Больничный',
  other: 'Отсутствие',
};

export const petSize = {
  small: 'Маленький',
  medium: 'Средний',
  large: 'Крупный',
};

/** Appointments that occupy the groomer's time. */
export const isActiveAppointment = (a) => a.status === 'booked' || a.status === 'confirmed';
