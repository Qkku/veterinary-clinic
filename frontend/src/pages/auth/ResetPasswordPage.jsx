import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '@/api/client';
import { useApiMutation } from '@/api/hooks';
import { validateNewPassword, validateRepeat } from '@/lib/validation';
import { Button, ButtonLink } from '@/ui/Button';
import { Field, PasswordInput } from '@/ui/form';
import { Notice } from '@/ui/QueryState';
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password,setPassword] = useState('');
  const [repeat,setRepeat] = useState('');
  const error = validateNewPassword(password) || validateRepeat(password,repeat);
  const save = useApiMutation(() => api.post('Password/confirm',{token,newPassword:password},{auth:false}));
  return <div className="container page auth-page"><form className="card auth-card" onSubmit={e=>{e.preventDefault();if(token&&!error&&!save.isPending)save.mutate();}}><h1>Новый пароль</h1>{save.isSuccess ? <><Notice kind="success" message="Пароль изменён."/><ButtonLink to="/login">Войти</ButtonLink></> : !token ? <Notice kind="error" message="Откройте ссылку из письма."/> : <><Field label="Новый пароль" hint="От 8 символов">{props=><PasswordInput {...props} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/>}</Field><Field label="Повторите пароль">{props=><PasswordInput {...props} autoComplete="new-password" value={repeat} onChange={e=>setRepeat(e.target.value)}/>}</Field><Notice kind="error" message={save.error?.message}/><Button type="submit" disabled={!!error||save.isPending}>Сохранить пароль</Button></>}</form></div>;
}
