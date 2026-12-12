import { useState } from 'react';
import { useAuth } from '@/auth/context';
import { PageHeader } from '@/layouts/PanelLayout';
import { api } from '@/api/client';
import { uploadImage } from '@/api/endpoints';
import { useApiMutation, keys } from '@/api/hooks';
import { assetUrl } from '@/config';
import { validateName, validatePhone } from '@/lib/validation';
import { Button } from '@/ui/Button';
import { Field, ImagePicker } from '@/ui/form';
import { Notice } from '@/ui/QueryState';
import { PortfolioGallery } from '@/features/catalog/PortfolioGallery';

const fields = [ ['name','Имя и фамилия',100], ['phone','Телефон',30], ['age','Возраст',100], ['specialization','Специализация',150], ['experienceYears','Стаж, лет',100], ['education','Образование',255] ];
function ProfileEditor({ user, onClose }) {
  const [draft,setDraft] = useState(() => Object.fromEntries(fields.map(([key]) => [key,user[key] ?? ''])));
  const reset = useApiMutation(() => api.post('Password/request-authenticated'));
  const save = useApiMutation(() => api.put('GroomerCabinet/me', {...draft, name:draft.name.trim(), phone:draft.phone.trim() || null, age:draft.age === '' ? null : Number(draft.age), experienceYears:draft.experienceYears === '' ? null : Number(draft.experienceYears)}), {invalidate:[['profile'],keys.groomers],onSuccess:onClose});
  return <form onSubmit={e=>{e.preventDefault(); if(!validateName(draft.name) && !validatePhone(draft.phone)) save.mutate();}}>
    <fieldset disabled={save.isPending} className="groomer-profile-grid">
      {fields.map(([key,label,max]) => {const numeric = key === 'age' || key === 'experienceYears'; return <Field key={key} label={label} error={key==='name'?validateName(draft.name):key==='phone'?validatePhone(draft.phone):undefined}>{props=><input {...props} type={numeric?'number':key==='phone'?'tel':'text'} min={numeric?(key==='age'?18:0):undefined} max={numeric?max:undefined} step={numeric?1:undefined} maxLength={numeric?undefined:max} autoComplete={key==='name'?'name':key==='phone'?'tel':undefined} required={key==='name'} value={draft[key]} onChange={e=>setDraft(old=>({...old,[key]:e.target.value}))}/>}</Field>;})}
    </fieldset>
    <div className="actions" style={{marginTop:16}}>
      <Button variant="secondary" disabled={reset.isPending || save.isPending} onClick={()=>reset.mutate()}>{reset.isPending ? 'Отправляем…' : 'Сменить пароль'}</Button>
    </div>
    <p className="muted small">Ссылка для смены пароля будет отправлена на вашу почту.</p>
    <Notice message={reset.isSuccess ? 'Ссылка для смены пароля отправлена на вашу почту.' : ''}/>
    <Notice kind="error" message={reset.error?.message}/>
    <Notice kind="error" message={save.error?.message}/>
    <div className="actions"><Button type="submit" disabled={save.isPending || !!validateName(draft.name) || !!validatePhone(draft.phone)}>Сохранить</Button><Button variant="ghost" onClick={onClose} disabled={save.isPending}>Отмена</Button></div>
  </form>;
}
export function GroomerProfilePage() {
  const { user } = useAuth();
  const [editing,setEditing] = useState(false);
  const [file,setFile] = useState(null);
  const [message,setMessage] = useState('');
  const photo = useApiMutation(f=>uploadImage('groomers',user.id,f), {invalidate:[['profile'],keys.groomers],onSuccess:()=>{setFile(null);setMessage('Фотография обновлена.');}});
  return <>
    <PageHeader title="Профиль" />
    <div className="card">
      <div className="actions">{user.imageUrl ? <img className="groomer-profile-photo" src={assetUrl(user.imageUrl)} alt="Фото мастера"/> : <span className="groomer-profile-photo">{user.name?.[0]?.toUpperCase()}</span>}<div><h2>{user.name}</h2><p className="muted">Email: {user.email}</p><small className="muted">Электронную почту изменить нельзя.</small></div></div>
      <ImagePicker file={file} onChange={setFile} label="Изменить аватар" />
      {file && <Button disabled={photo.isPending} onClick={()=>photo.mutate(file)}>Сохранить фотографию</Button>}
      <Notice kind="error" message={photo.error?.message}/><Notice message={message} onClose={()=>setMessage('')}/>
      {editing ? <ProfileEditor user={user} onClose={()=>setEditing(false)}/> : <><dl className="facts">{fields.map(([key,label])=><div className="facts-row" key={key}><dt>{label}</dt><dd>{user[key] ?? 'Не указано'}</dd></div>)}</dl><Button variant="secondary" onClick={()=>setEditing(true)}>Редактировать профиль</Button></>}
    </div>
    <section className="card" style={{marginTop:16}}><h2>Портфолио</h2><PortfolioGallery groomerId={user.id} editable /></section>
  </>;
}
