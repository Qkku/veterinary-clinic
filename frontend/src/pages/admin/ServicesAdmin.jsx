import { useState } from 'react';
import { createService, deleteService, updateService } from '@/api/endpoints';
import { keys, saveWithPhoto, useApiMutation, useServices } from '@/api/hooks';
import { assetUrl } from '@/config';
import { PageHeader } from '@/layouts/PanelLayout';
import { formatRub } from '@/lib/format';
import { Button } from '@/ui/Button';
import { ConfirmDialog, Modal } from '@/ui/Modal';
import { Field, ImagePicker } from '@/ui/form';
import { Notice, QueryState } from '@/ui/QueryState';
import { StatusBadge } from '@/ui/StatusBadge';

const visibility = { active: 'На сайте', inactive: 'Скрыта' };

function ServiceForm({ service, onDone }) {
  const [form, setForm] = useState({
    name: service?.name ?? '',
    description: service?.description ?? '',
    price: service?.price ?? '',
    durationMinutes: service?.durationMinutes ?? 60,
    isActive: service?.isActive !== false,
  });
  const [photo, setPhoto] = useState(null);
  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }));

  const save = useApiMutation(
    () => {
      const body = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        price: Number(form.price),
        durationMinutes: Number(form.durationMinutes),
        isActive: form.isActive,
        // PUT replaces imageUrl too, so the current photo has to be sent back.
        imageUrl: service?.imageUrl ?? null,
      };
      return saveWithPhoto(() => (service ? updateService(service.id, body) : createService(body)), {
        category: 'services',
        file: photo,
      });
    },
    { invalidate: [keys.services], onSuccess: ({ photoError }) => onDone(photoError) },
  );

  return (
    <form className="compact-admin-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (form.description.trim().length < 50) { event.currentTarget.querySelector("textarea").focus(); return; }
        save.mutate();
      }}
    >
      <fieldset disabled={save.isPending}>
        <Field label="Название">
          {(props) => <input {...props} required maxLength={150} value={form.name} onChange={set('name')} />}
        </Field>
        <Field label="Описание" hint={`${form.description.trim().length} / минимум 50 символов`}>
          {(props) => <textarea {...props} rows={2} required minLength={50} value={form.description} onChange={set('description')} />}
        </Field>
        <div className="form-row">
          <Field label="Цена, ₽">
            {(props) => <input {...props} type="number" required min={0} step={100} value={form.price} onChange={set('price')} />}
          </Field>
          <Field label="Длительность, мин">
            {(props) => (
              <input {...props} type="number" required min={30} max={1440} step={30} value={form.durationMinutes} onChange={set('durationMinutes')} />
            )}
          </Field>
        </div>
        <label className="checkbox">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
          Показывать на сайте и принимать запись
        </label>
        <ImagePicker currentUrl={service?.imageUrl} file={photo} onChange={setPhoto} />
      </fieldset>
      <Notice message={save.error?.message} kind="error" />
      <div className="actions actions-end">
        <Button variant="ghost" disabled={save.isPending} onClick={() => onDone()}>
          Отмена
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Сохраняем…' : 'Сохранить'}
        </Button>
      </div>
    </form>
  );
}

export function ServicesAdmin() {
  const services = useServices();
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [message, setMessage] = useState(null);

  const remove = useApiMutation((service) => deleteService(service.id), {
    invalidate: [keys.services],
    onSuccess: () => {
      setRemoving(null);
      setMessage({ kind: 'success', text: 'Услуга удалена.' });
    },
  });

  function finishEditing(photoError) {
    setEditing(null);
    if (photoError === undefined) return;
    setMessage(
      photoError
        ? { kind: 'warning', text: `Услуга сохранена, но фото не загрузилось: ${photoError.message}` }
        : { kind: 'success', text: 'Сохранено.' },
    );
  }

  return (
    <>
      <PageHeader title="Услуги">
        <Button onClick={() => setEditing('new')}>Добавить услугу</Button>
      </PageHeader>
      <Notice message={message?.text} kind={message?.kind} onClose={() => setMessage(null)} />

      <QueryState query={services} empty="Услуг пока нет.">
        {(rows) => (
          <div className="stack">
            {rows.map((s) => (
              <article key={s.id} className="card row-card">
                {s.imageUrl ? <img src={assetUrl(s.imageUrl)} alt="" className="row-thumb" /> : <span className="row-thumb" aria-hidden="true" />}
                <div className="row-card-body">
                  <h3>{s.name}</h3>
                  <p className="muted small">
                    {formatRub(s.price)} · {s.durationMinutes} мин
                  </p>
                  {s.description && <p className="small">{s.description}</p>}
                </div>
                <StatusBadge value={s.isActive === false ? 'inactive' : 'active'} labels={visibility} />
                <div className="actions">
                  <Button variant="secondary" size="sm" onClick={() => setEditing(s)}>
                    Изменить
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setRemoving(s)}>
                    Удалить
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </QueryState>

      {editing && (
        <Modal title={editing === 'new' ? 'Новая услуга' : 'Изменить услугу'} onClose={() => setEditing(null)}>
          <ServiceForm service={editing === 'new' ? null : editing} onDone={finishEditing} />
        </Modal>
      )}
      {removing && (
        <ConfirmDialog
          title="Удалить услугу"
          message={`Удалить «${removing.name}»? Если на услугу уже были записи, сервер не даст её удалить — тогда снимите флажок «Показывать на сайте».`}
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
