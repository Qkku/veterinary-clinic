import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { activateGroomer } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { Button, ButtonLink } from '@/ui/Button';
import { Field, PasswordInput } from '@/ui/form';
import { Notice } from '@/ui/QueryState';
import { compact, validateNewPassword, validateRepeat } from '@/lib/validation';

/** Target of the invitation email sent when an admin adds a groomer: /activate-groomer?token=... */
export function ActivateGroomerPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [errors, setErrors] = useState({});
  const mutation = useApiMutation(() => activateGroomer(token, password));

  function submit(event) {
    event.preventDefault();
    const found = compact({ password: validateNewPassword(password, 100), repeat: validateRepeat(password, repeat) });
    setErrors(found);
    if (!Object.keys(found).length) mutation.mutate();
  }

  return (
    <div className="container page auth-page">
      <div className="card auth-card">
        <h1>Активация аккаунта мастера</h1>
        {!token ? (
          <p className="alert alert-error">В ссылке нет кода приглашения. Откройте ссылку из письма целиком.</p>
        ) : mutation.isSuccess ? (
          <>
            <Notice message={mutation.data?.message ?? 'Аккаунт активирован.'} />
            <ButtonLink to="/login">Войти</ButtonLink>
          </>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="muted">Придумайте пароль. Входить в кабинет нужно с email, на который пришло приглашение.</p>
            <fieldset disabled={mutation.isPending}>
              <Field label="Пароль" hint="От 8 символов" error={errors.password}>
                {(props) => <PasswordInput {...props} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
              </Field>
              <Field label="Пароль ещё раз" error={errors.repeat}>
                {(props) => <PasswordInput {...props} autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />}
              </Field>
            </fieldset>
            <Notice message={mutation.error?.message} kind="error" />
            <Button type="submit" className="full" disabled={mutation.isPending}>
              {mutation.isPending ? 'Сохраняем…' : 'Активировать'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
