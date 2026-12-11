import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { roles } from '@/api/endpoints';
import { homePathFor, useAuth } from '@/auth/context';
import { ResendConfirmation } from '@/features/auth/ResendConfirmation';
import { Button } from '@/ui/Button';
import { Field, PasswordInput } from '@/ui/form';
import { Notice } from '@/ui/QueryState';
import { validateEmail } from '@/lib/validation';

export function LoginPage() {
  const { status, role, signIn, notice, clearNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [error, setError] = useState('');
  // The API answers 403 both for an unconfirmed email and for a ban; only the message tells them apart.
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [busy, setBusy] = useState(false);

  if (status !== 'anonymous' && !busy) return <Navigate to={homePathFor(role)} replace />;

  async function submit(event) {
    event.preventDefault();
    const invalidEmail = validateEmail(email);
    setEmailError(invalidEmail);
    if (invalidEmail || !password) {
      if (!password) setError('Введите пароль.');
      return;
    }
    setBusy(true);
    setError('');
    setNeedsConfirmation(false);
    clearNotice();
    try {
      const session = await signIn({ email: email.trim(), password });
      // Only customers can book, so a saved "from" page is meaningful for them only.
      const target = session.role === roles.client && from ? from : homePathFor(session.role);
      navigate(target, { replace: true });
    } catch (e) {
      setError(e.message);
      setNeedsConfirmation(e.status === 403 && /почт/i.test(e.message));
      setBusy(false);
    }
  }

  return (
    <div className="container page auth-page">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1>Вход</h1>
        {from && <p className="muted">Войдите, чтобы продолжить запись.</p>}
        <Notice message={notice} kind="warning" />

        <Field label="Email" error={emailError}>
          {(props) => (
            <input
              {...props}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => email && setEmailError(validateEmail(email))}
            />
          )}
        </Field>
        <Field label="Пароль">
          {(props) => (
            <PasswordInput {...props} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>

        <Notice message={error} kind="error" />
        {needsConfirmation && <ResendConfirmation key={email.trim()} email={email.trim()} />}
        <Button type="submit" className="full" disabled={busy}>
          {busy ? 'Входим…' : 'Войти'}
        </Button>
        <p className="muted center small">
          Нет аккаунта?{' '}
          <Link to="/register" state={location.state}>
            Зарегистрироваться
          </Link>
        </p>
      </form>
    </div>
  );
}
