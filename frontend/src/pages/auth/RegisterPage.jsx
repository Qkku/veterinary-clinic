import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { register } from '@/api/endpoints';
import { ResendConfirmation } from '@/features/auth/ResendConfirmation';
import { homePathFor, useAuth } from '@/auth/context';
import { useApiMutation } from '@/api/hooks';
import { Button, ButtonLink } from '@/ui/Button';
import { Field, PasswordInput } from '@/ui/form';
import { Notice } from '@/ui/QueryState';
import { compact, validateEmail, validateName, validateNewPassword, validatePhone, validateRepeat } from '@/lib/validation';

const emptyForm = { name: '', email: '', phone: '', password: '', repeat: '' };

const validate = (form) =>
  compact({
    name: validateName(form.name),
    email: validateEmail(form.email),
    phone: validatePhone(form.phone),
    password: validateNewPassword(form.password),
    repeat: validateRepeat(form.password, form.repeat),
  });

export function RegisterPage() {
  const { status, role } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [consent, setConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const mutation = useApiMutation(register);

  if (status !== 'anonymous') return <Navigate to={homePathFor(role)} replace />;

  if (mutation.isSuccess) {
    return (
      <div className="container page auth-page">
        <div className="card auth-card">
          <h1>Почти готово</h1>
          <p>{mutation.data?.message ?? 'Аккаунт создан.'}</p>
          <p className="muted">
            Письмо отправлено на <strong>{form.email.trim()}</strong>. Ссылка действует 24 часа.
          </p>
          <ResendConfirmation email={form.email.trim()} waitFirst />
          <ButtonLink to="/login">Ко входу</ButtonLink>
        </div>
      </div>
    );
  }

  const change = (field) => (event) => {
    const next = { ...form, [field]: event.target.value };
    setForm(next);
    if (submitted) setErrors(validate(next));
  };

  function submit(event) {
    event.preventDefault();
    if (!consent) return;
    setSubmitted(true);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    mutation.mutate(
      { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || null, password: form.password },
      { onError: (error) => setErrors((prev) => ({ ...prev, ...error.fieldErrors })) },
    );
  }

  return (
    <div className="container page auth-page">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1>Регистрация</h1>
        <p className="muted">После регистрации подтвердите почту по ссылке из письма.</p>
        <fieldset disabled={mutation.isPending}>
          <Field label="Имя" error={errors.name}>
            {(props) => <input {...props} autoComplete="name" maxLength={100} value={form.name} onChange={change('name')} />}
          </Field>
          <Field label="Email" error={errors.email}>
            {(props) => <input {...props} type="email" autoComplete="email" maxLength={150} value={form.email} onChange={change('email')} />}
          </Field>
          <Field label="Телефон" hint="Необязательно. Пригодится мастеру, если что-то изменится." error={errors.phone}>
            {(props) => (
              <input {...props} type="tel" autoComplete="tel" maxLength={30} placeholder="+7 900 000-00-00" value={form.phone} onChange={change('phone')} />
            )}
          </Field>
          <Field label="Пароль" hint="От 8 символов" error={errors.password}>
            {(props) => <PasswordInput {...props} autoComplete="new-password" value={form.password} onChange={change('password')} />}
          </Field>
          <Field label="Пароль ещё раз" error={errors.repeat}>
            {(props) => <PasswordInput {...props} autoComplete="new-password" value={form.repeat} onChange={change('repeat')} />}
          </Field>
        </fieldset>
        <div className="consent-box"><strong>Обработка персональных данных</strong><p className="small muted">Для регистрации и онлайн-записи мы используем ваши имя, телефон и email.</p><label><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Я согласна(ен) на обработку персональных данных для регистрации и записи на услуги.</label></div>
        <Notice message={mutation.error?.message} kind="error" />
        <Button type="submit" className="full" disabled={mutation.isPending || !consent}>
          {mutation.isPending ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
        </Button>
        <p className="muted center small">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>
    </div>
  );
}
