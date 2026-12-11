import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createPet, deletePet, getMyPets, updatePet } from '@/api/endpoints';
import { keys, saveWithPhoto, useApiMutation } from '@/api/hooks';
import { assetUrl } from '@/config';
import { breeds } from '@/lib/breeds';
import { formatYears } from '@/lib/format';
import { petSize } from '@/lib/statuses';
import { Button } from '@/ui/Button';
import { ConfirmDialog, Modal } from '@/ui/Modal';
import { Field, ImagePicker } from '@/ui/form';
import { Notice, QueryState } from '@/ui/QueryState';

function PetForm({ pet, onDone }) {
  const [form, setForm] = useState({
    name: pet?.name ?? '',
    breed: pet?.breed ?? '',
    age: pet?.age ?? '',
    size: pet?.size ?? '',
    notes: pet?.notes ?? '',
  });
  const [photo, setPhoto] = useState(null);
  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }));

  const save = useApiMutation(
    () => {
      const body = {
        name: form.name.trim(),
        breed: form.breed.trim() || null,
        age: form.age === '' ? null : Number(form.age),
        size: form.size || null,
        notes: form.notes.trim() || null,
      };
      return saveWithPhoto(() => (pet ? updatePet(pet.id, body) : createPet(body)), { category: 'pets', file: photo });
    },
    { invalidate: [keys.pets], onSuccess: ({ photoError }) => onDone(photoError) },
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <fieldset disabled={save.isPending}>
        <Field label="Кличка">
          {(props) => <input {...props} required maxLength={100} value={form.name} onChange={set('name')} />}
        </Field>
        <Field label="Порода" hint="Выберите из списка или впишите свою">
          {(props) => (
            <>
              <input {...props} list="breed-options" maxLength={100} value={form.breed} onChange={set('breed')} />
              <datalist id="breed-options">
                {breeds.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <div className="form-row">
          <Field label="Возраст, лет">
            {(props) => <input {...props} type="number" min={0} max={40} step={1} value={form.age} onChange={set('age')} />}
          </Field>
          <Field label="Размер">
            {(props) => (
              <select {...props} value={form.size} onChange={set('size')}>
                <option value="">Не указан</option>
                {Object.entries(petSize).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <Field label="Особенности" hint="Аллергии, страхи, поведение — всё, что пригодится мастеру">
          {(props) => <textarea {...props} rows={3} maxLength={1000} value={form.notes} onChange={set('notes')} />}
        </Field>
        <ImagePicker currentUrl={pet?.imageUrl} file={photo} onChange={setPhoto} />
      </fieldset>
      <Notice message={save.error?.message} kind="error" />
      <div className="actions actions-end">
        <Button variant="ghost" disabled={save.isPending} onClick={() => onDone()}>
          Отмена
        </Button>
        <Button type="submit" disabled={save.isPending || !form.name.trim()}>
          {save.isPending ? 'Сохраняем…' : 'Сохранить'}
        </Button>
      </div>
    </form>
  );
}

export function PetsTab() {
  const pets = useQuery({ queryKey: keys.pets, queryFn: getMyPets });
  const [editing, setEditing] = useState(null); // null | 'new' | pet
  const [removing, setRemoving] = useState(null);
  const [message, setMessage] = useState(null);

  const remove = useApiMutation((pet) => deletePet(pet.id), {
    invalidate: [keys.pets],
    onSuccess: () => {
      setRemoving(null);
      setMessage({ kind: 'success', text: 'Питомец удалён.' });
    },
  });

  function finishEditing(photoError) {
    setEditing(null);
    if (photoError === undefined) return; // cancelled
    setMessage(
      photoError
        ? { kind: 'warning', text: `Данные сохранены, но фото не загрузилось: ${photoError.message}` }
        : { kind: 'success', text: 'Сохранено.' },
    );
  }

  return (
    <>
      <div className="section-header">
        <h2>Питомцы</h2>
        <Button size="sm" onClick={() => setEditing('new')}>
          Добавить питомца
        </Button>
      </div>
      <Notice message={message?.text} kind={message?.kind} onClose={() => setMessage(null)} />

      <QueryState query={pets} empty="Добавьте питомца, чтобы записаться на груминг.">
        {(data) => (
          <div className="stack">
            {data.map((pet) => (
              <article key={pet.id} className="card pet-card">
                {pet.imageUrl && <img src={assetUrl(pet.imageUrl)} alt="" className="pet-photo" loading="lazy" />}
                <div>
                  <h3>{pet.name}</h3>
                  <p className="muted small">
                    {[pet.breed, pet.age != null && formatYears(pet.age), petSize[pet.size]].filter(Boolean).join(' · ') ||
                      'Порода и возраст не указаны'}
                  </p>
                  {pet.notes && <p className="small">{pet.notes}</p>}
                  <div className="actions">
                    <Button variant="secondary" size="sm" onClick={() => setEditing(pet)}>
                      Изменить
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setRemoving(pet)}>
                      Удалить
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </QueryState>

      {editing && (
        <Modal title={editing === 'new' ? 'Новый питомец' : `${editing.name}: изменить`} onClose={() => setEditing(null)}>
          <PetForm pet={editing === 'new' ? null : editing} onDone={finishEditing} />
        </Modal>
      )}
      {removing && (
        <ConfirmDialog
          title="Удалить питомца"
          message={`Удалить «${removing.name}»? Вместе с питомцем сервер удалит и связанные с ним записи.`}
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
