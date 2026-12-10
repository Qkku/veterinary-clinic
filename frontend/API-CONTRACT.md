# API-контракт существующего GroomingSalon.API

Frontend настроен на API из исходного архива backend. Backend не изменяется.

## Авторизация
- `POST /api/Users/register` — регистрация клиента: `{ name, email, phone, password }`.
- `POST /api/Auth/login` — вход клиента/администратора: `{ email, password }`, ответ `{ token, user }`.
- `POST /api/Auth/groomer-login` — вход грумера: `{ email, password }`, ответ `{ token, groomer }`.
- `GET /api/Auth/me` — профиль клиента/администратора.
- `GET /api/GroomerCabinet/me` — профиль грумера.
- `POST /api/Users/confirm-email` — подтверждение почты: `{ token }`.
- В текущем backend нет метода повторной отправки письма подтверждения.

## Каталог
- `GET /api/Services`, `GET /api/Groomers` — каталог.
- `GET/POST/PUT/DELETE /api/Pets` — питомцы текущего клиента. Поля: `name`, `age`, `breed`, `size` (`small|medium|large`), `notes`; поля `type` в модели backend нет.
- `GET /api/Schedule/available?date=YYYY-MM-DD&serviceId=...&groomerId=...` — свободные слоты.
- `POST /api/Appointments` — `{ petId, serviceId, groomerId, startDatetime, comment }`.

## Кабинеты
- `GET /api/Appointments` — записи клиента; `GET /api/Appointments/all` — записи администратора с серверными фильтрами `dateFrom`, `dateTo`, `groomerId`, `userId`, `petId`, `serviceId`, `status`, `search`.
- `DELETE /api/Appointments/{id}` — отмена клиентом.
- `PUT /api/Appointments/{id}/status` — `{ status }`; поддерживаются `booked`, `confirmed`, `completed`, `cancelled`, `no_show`. Причина отмены в модели backend не предусмотрена.
- `GET /api/GroomerCabinet/schedule?date=...` — недельное расписание грумера.
- `GET /api/GroomerCabinet/reviews` — опубликованные отзывы грумера.
- `GET/POST /api/Reviews`; `GET /api/Reviews/public`, `/all`, `/pending`; `PATCH /api/Reviews/{id}/moderate` — `{ status: approved|rejected }`.
- `GET /api/LeaveRequests` (Admin), `GET /api/LeaveRequests/my` и `POST /api/LeaveRequests` (Groomer); `PATCH /api/LeaveRequests/{id}/decision` (Admin).
- `GET/POST/PUT/DELETE /api/GroomerTimeOff` — периоды отсутствия; изменение/создание доступно администратору.
- `GET/PUT /api/AdminGroomerSchedules/{groomerId}` — рабочий график конкретного мастера.
- `GET /api/Notifications`, `PUT /api/Notifications/{id}/read`, `PUT /api/Notifications/read-all`.
- `POST /api/Images/{category}/{id}` — загрузка изображения (multipart, поле `file`).
- `GET /api/GroomerPortfolio/{groomerId}`, `DELETE /api/GroomerPortfolio/{id}`.

Все защищённые методы используют `Authorization: Bearer <token>`.
