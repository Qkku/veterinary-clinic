import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/context';
import { api } from '@/api/client';
import { uploadImage } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { assetUrl } from '@/config';
import { formatUtcDay } from '@/lib/dates';
import { validateName, validatePhone } from '@/lib/validation';
import { Button } from '@/ui/Button';
import { Field, ImagePicker } from '@/ui/form';
import { Notice } from '@/ui/QueryState';

export function ProfileTab({ editingPage = false }) {
  const navigate = useNavigate();
  return editingPage ? <ProfileEditor onClose={() => navigate('/account')} /> : <ProfileView onEdit={() => navigate('/account/edit')} />;
}

function ProfileView({ onEdit }) {
  const { user } = useAuth();
  return <>
    <h2>Профиль</h2>
    {user.imageUrl && <img className="profile-avatar" src={assetUrl(user.imageUrl)} alt="Фото профиля" />}
    <dl className="facts"><dt>Имя</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email}</dd><dt>Телефон</dt><dd>{user.phone || 'не указан'}</dd>{user.createdAt && <><dt>С нами с</dt><dd>{formatUtcDay(user.createdAt)}</dd></>}</dl>
    <div className="actions actions-end">
      <Button onClick={onEdit}>Редактировать</Button>
    </div>
  </>;
}

function ProfileEditor({ onClose }) {
  const { user, retryProfile } = useAuth();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [photo, setPhoto] = useState(null);
  const [message, setMessage] = useState('');
  const save = useApiMutation(async () => {
    await api.put('Users/me', { name: name.trim(), phone: phone.trim() || null });
    try { if (photo) await uploadImage('users', user.id, photo); }
    finally { await retryProfile(); }
  }, { onSuccess: () => { setPhoto(null); setMessage('Профиль сохранён.'); } });
  const reset = useApiMutation(() => api.post('Password/request-authenticated'), { onSuccess: () => setMessage('Ссылка для изменения пароля отправлена на вашу почту.') });
  return <>
    <h2>Редактирование профиля</h2>
    <Notice message={message} kind="success" />
    <Notice message={reset.error?.message} kind="error" />
    <form onSubmit={e => {e.preventDefault(); if (!validateName(name) && !validatePhone(phone)) save.mutate();}}><fieldset disabled={save.isPending}><Field label="Имя" error={validateName(name)}>{props => <input {...props} value={name} onChange={e => setName(e.target.value)} />}</Field><Field label="Телефон" error={validatePhone(phone)}>{props => <input {...props} type="tel" value={phone} onChange={e => setPhone(e.target.value)} />}</Field><ImagePicker currentUrl={user.imageUrl} file={photo} onChange={setPhoto}/></fieldset><div className="actions"><Button variant="secondary" disabled={reset.isPending || save.isPending} onClick={() => {setMessage('');reset.mutate();}}>Сменить пароль</Button></div><p className="muted small">Ссылка для смены пароля будет отправлена на вашу почту.</p><Notice message={save.error?.message} kind="error"/><div className="actions actions-end"><Button variant="ghost" onClick={onClose} disabled={save.isPending}>Отмена</Button><Button type="submit" disabled={save.isPending || !!validateName(name) || !!validatePhone(phone)}>Сохранить</Button></div></form>
  </>;
}
