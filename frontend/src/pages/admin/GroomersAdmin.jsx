import { useState } from 'react';
import { createGroomer, createTimeOff, deleteGroomer, deleteTimeOff, updateGroomer } from '@/api/endpoints';
import { saveWithPhoto, useApiMutation } from '@/api/hooks';
import { PortfolioGallery } from '@/features/catalog/PortfolioGallery';
import { PageHeader } from '@/layouts/PanelLayout';
import { datePart, formatDay, todayKey } from '@/lib/dates';
import { formatYears } from '@/lib/format';
import { timeOffType } from '@/lib/statuses';
import { Button } from '@/ui/Button';
import { Portrait } from '@/ui/brand';
import { ConfirmDialog, Modal } from '@/ui/Modal';
import { Field, ImagePicker } from '@/ui/form';
import { ErrorMessage, Notice, QueryState } from '@/ui/QueryState';
import { StatusBadge } from '@/ui/StatusBadge';
import { adminKeys, groomerKeys, useAdminGroomers, useTimeOffs } from './data';
import { ScheduleEditor } from './ScheduleEditor';
import { WeekCalendar } from './WeekCalendar';

const accountStatus = { active: 'Работает', inactive: 'Не работает' };
const numberOrNull = (value) => (value === '' || value == null ? null : Number(value));

function GroomerForm({ groomer, onDone, onSchedule }) {
  const [form, setForm] = useState({
    name: groomer?.name ?? '',
    email: groomer?.email ?? '',
    phone: groomer?.phone ?? '',
    age: groomer?.age ?? '',
    specialization: groomer?.specialization ?? '',
    experienceYears: groomer?.experienceYears ?? '',
    education: groomer?.education ?? '',
    isActive: groomer?.isActive !== false,
  });
  const [photo, setPhoto] = useState(null);
  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }));

  const save = useApiMutation(
    () => {
      const body = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        age: numberOrNull(form.age),
        specialization: form.specialization.trim() || null,
        experienceYears: numberOrNull(form.experienceYears),
        education: form.education.trim() || null,
      };
      const request = groomer
        ? () => updateGroomer(groomer.id, { ...body, isActive: form.isActive })
        : () => createGroomer(body);
      return saveWithPhoto(request, { category: 'groomers', file: photo });
    },
    { invalidate: groomerKeys, onSuccess: ({ result, photoError }) => onDone({ result, photoError, created: !groomer }) },
  );

  return (
    <div className="compact-admin-form">
    <form id="admin-groomer-details"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      {!groomer && <p className="muted small">Мастер получит письмо со ссылкой: по ней он сам задаст пароль.</p>}
      <fieldset disabled={save.isPending}>
        <Field label="Имя и фамилия">{(props) => <input {...props} required maxLength={100} value={form.name} onChange={set('name')} />}</Field>
        <div className="form-row">
          <Field label="Email">{(props) => <input {...props} type="email" required maxLength={150} value={form.email} onChange={set('email')} />}</Field>
          <Field label="Телефон">{(props) => <input {...props} type="tel" maxLength={30} value={form.phone} onChange={set('phone')} />}</Field>
        </div>
        <Field label="Специализация">
          {(props) => <input {...props} maxLength={150} placeholder="Например: стрижка собак мелких пород" value={form.specialization} onChange={set('specialization')} />}
        </Field>
        <div className="form-row">
          <Field label="Стаж, лет">
            {(props) => <input {...props} type="number" min={0} max={100} value={form.experienceYears} onChange={set('experienceYears')} />}
          </Field>
          <Field label="Возраст">{(props) => <input {...props} type="number" min={18} required max={100} value={form.age} onChange={set('age')} />}</Field>
        </div>
        <Field label="Образование">{(props) => <input {...props} maxLength={255} value={form.education} onChange={set('education')} />}</Field>
        {groomer && (
          <>
            <label className="checkbox">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              Работает: виден на сайте и может входить в кабинет
            </label>

          </>
        )}
        <ImagePicker currentUrl={groomer?.imageUrl} file={photo} onChange={setPhoto} />
      </fieldset>
    </form>
      {groomer && (
        <section style={{ borderTop: '1px solid var(--line)', paddingTop: 16, marginTop: 16 }}>
          <h3 style={{ margin: '0 0 12px' }}>Портфолио</h3>
          <PortfolioGallery groomerId={groomer.id} editable />
        </section>
      )}
      <Notice message={save.error?.message} kind="error" />
      <div className="actions actions-end" style={{ borderTop: '1px solid var(--line)', paddingTop: 16, marginTop: 20, flexWrap: 'wrap' }}>
        <Button variant="ghost" disabled={save.isPending} onClick={() => onDone(null)}>
          Отмена
        </Button>
        {groomer && <Button variant="secondary" disabled={save.isPending} onClick={onSchedule}>Настроить график</Button>}
        <Button type="submit" form="admin-groomer-details" disabled={save.isPending}>
          {save.isPending ? 'Сохраняем…' : groomer ? 'Сохранить' : 'Добавить и пригласить'}
        </Button>
      </div>
    </div>
  );
}

function Absences({ groomer }) {
  const timeOffs = useTimeOffs();
  const remove = useApiMutation((id) => deleteTimeOff(id), { invalidate: [adminKeys.timeOffs, ['slots']] });
  const today = todayKey();
  const [adding,setAdding]=useState(false);
  const [absence,setAbsence]=useState({startDatetime:'',endDatetime:'',type:'other',comment:''});
  const add=useApiMutation(()=>createTimeOff({...absence,groomerId:groomer.id,startDatetime:absence.startDatetime+':00',endDatetime:absence.endDatetime+':00'}),{invalidate:[adminKeys.timeOffs,['slots']],onSuccess:()=>setAdding(false)});
  const change=key=>e=>setAbsence(old=>({...old,[key]:e.target.value}));

  return (
    <QueryState query={timeOffs}>
      {(rows) => {
        const own = rows.filter((t) => t.groomerId === groomer.id && datePart(t.endDatetime) >= today);
        return (
          <>
            {!own.length && <p className="muted">Отсутствий не запланировано.</p>}
            <ul className="list">
              {own.map((t) => (
                <li key={t.id}>
                  <div>
                    <strong>
                      {timeOffType[t.type] ?? 'Отсутствие'}: {formatDay(t.startDatetime)} — {formatDay(t.endDatetime)}
                    </strong>
                    {t.comment && <p className="muted small">{t.comment}</p>}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={remove.isPending}
                    onClick={() => window.confirm('Удалить период отсутствия? Время снова станет доступно для записи.') && remove.mutate(t.id)}
                  >
                    Удалить
                  </Button>
                </li>
              ))}
            </ul>
            <ErrorMessage error={remove.error} />
            <Button variant="secondary" onClick={()=>setAdding(!adding)}>{adding?'Отмена':'Добавить отсутствие'}</Button>
            {adding&&<form onSubmit={e=>{e.preventDefault();if(absence.startDatetime<absence.endDatetime)add.mutate();}}><div className="form-row"><Field label="Начало">{p=><input {...p} type="datetime-local" required value={absence.startDatetime} onChange={change('startDatetime')}/>}</Field><Field label="Окончание">{p=><input {...p} type="datetime-local" required value={absence.endDatetime} onChange={change('endDatetime')}/>}</Field></div><Field label="Причина">{p=><select {...p} value={absence.type} onChange={change('type')}>{Object.entries(timeOffType).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>}</Field><Field label="Комментарий">{p=><input {...p} value={absence.comment} onChange={change('comment')}/>}</Field><Notice kind="error" message={absence.endDatetime&&absence.startDatetime>=absence.endDatetime?'Окончание должно быть позже начала.':add.error?.message}/><Button type="submit" disabled={add.isPending}>Сохранить отсутствие</Button></form>}
          </>
        );
      }}
    </QueryState>
  );
}

const panels = {
  edit: { title: 'Сведения о мастере', wide: false },
  schedule: { title: 'График работы', wide: true },
  absences: { title: 'Отсутствия' },
  portfolio: { title: 'Портфолио', wide: true },
};

export function GroomersAdmin() {
  const groomers = useAdminGroomers();
  const [open, setOpen] = useState(null); // { panel, groomer }
  const [removing, setRemoving] = useState(null);
  const [message, setMessage] = useState(null);

  const remove = useApiMutation((g) => deleteGroomer(g.id), {
    invalidate: groomerKeys,
    onSuccess: () => {
      setRemoving(null);
      setMessage({ kind: 'success', text: 'Мастер удалён.' });
    },
  });

  function finishEditing(outcome) {
    setOpen(null);
    if (!outcome) return;
    const base = outcome.created ? (outcome.result?.message ?? 'Мастер добавлен, приглашение отправлено.') : 'Сохранено.';
    setMessage(
      outcome.photoError
        ? { kind: 'warning', text: `${base} Фото не загрузилось: ${outcome.photoError.message}` }
        : { kind: 'success', text: base },
    );
  }

  const panel = open && panels[open.panel];

  return (
    <>
      <PageHeader title="Мастера">
        <Button onClick={() => setOpen({ panel: 'edit', groomer: null })}>Добавить мастера</Button>
      </PageHeader>
      <Notice message={message?.text} kind={message?.kind} onClose={() => setMessage(null)} />

      <QueryState query={groomers} empty="Мастеров пока нет.">
        {(rows) => (
          <div className="stack">
            {rows.map((g) => (
              <article key={g.id} className="card row-card">
                <Portrait name={g.name} imageUrl={g.imageUrl} className="row-thumb" />
                <div className="row-card-body">
                  <h3>{g.name}</h3>
                  <p className="muted small">
                    {[g.specialization, g.experienceYears != null && `стаж ${formatYears(g.experienceYears)}`, g.email, g.phone]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <StatusBadge value={g.isActive === false ? 'inactive' : 'active'} labels={accountStatus} />
                <div className="actions">
                  <Button variant="secondary" size="sm" onClick={() => setOpen({ panel: 'edit', groomer: g })}>
                    Сведения
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setOpen({ panel: 'schedule', groomer: g })}>
                    График
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setRemoving(g)}>
                    Удалить
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </QueryState>

      {open && (
        <Modal title={open.groomer ? `${panel.title}: ${open.groomer.name}` : 'Новый мастер'} wide={panel.wide} onClose={() => setOpen(null)}>
          {open.panel === 'edit' && <GroomerForm groomer={open.groomer} onDone={finishEditing} onSchedule={() => setOpen({panel: 'schedule', groomer: open.groomer})} />}
          {open.panel === 'schedule' && (
            <>
              <ScheduleEditor groomer={open.groomer} />
              <h3>Отпуска и отсутствия</h3>
              <Absences groomer={open.groomer} />
              <h3>Ближайшие недели</h3>
              <WeekCalendar groomers={[open.groomer]} />
            </>
          )}
          {open.panel === 'absences' && <Absences groomer={open.groomer} />}
          {open.panel === 'portfolio' && <PortfolioGallery groomerId={open.groomer.id} editable />}
        </Modal>
      )}
      {removing && (
        <ConfirmDialog
          title="Удалить мастера"
          message={`Удалить ${removing.name} вместе с графиком и портфолио? Если у мастера есть записи, сервер не даст удалить — тогда снимите флажок «Работает» в его сведениях.`}
          confirmLabel="Удалить"
          mutation={remove}
          onConfirm={() => remove.mutate(removing)}
          onClose={() => {
            remove.reset();
            setRemoving(null);
          }}
        />
      )}
    </>
  );
}
