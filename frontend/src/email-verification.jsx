import React, { useEffect, useState } from 'react';
import { API_URL } from './api';

// The backend endpoints are NOT included in the supplied frontend archive.
// Configure these paths only after they are confirmed with the backend owner.
const verificationPath = (import.meta.env.VITE_EMAIL_VERIFY_PATH || 'Users/confirm-email').replace(/^\/+/, '');
const resendPath = (
  import.meta.env.VITE_EMAIL_RESEND_PATH || 'Users/resend-confirmation'
).replace(/^\/+/, '');
const RESEND_DELAY = 60;
const cooldownKey = 'sherstyuga_email_resend_cooldown';

async function sendJson(path, body) {
  const response = await fetch(`${API_URL}/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || data?.title || `Ошибка сервера (${response.status})`);
  return data;
}

function getStoredCooldown() {
  try { return Math.max(0, Number(sessionStorage.getItem(cooldownKey) || 0)); } catch { return 0; }
}

function useResend(email) {
  const [expires, setExpires] = useState(getStoredCooldown);
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const seconds = Math.max(0, Math.ceil((expires - now) / 1000));
  useEffect(() => {
    if (!expires || expires <= Date.now()) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [expires]);
  const resend = async () => {
    if (!resendPath || !email || busy || seconds > 0) return;
    setBusy(true); setMessage('');
    try {
      await sendJson(resendPath, { email: email.trim() });
      const end = Date.now() + RESEND_DELAY * 1000;
      try { sessionStorage.setItem(cooldownKey, String(end)); } catch { /* private mode */ }
      setExpires(end); setNow(Date.now());
      setMessage('Запрос принят сервером. Если адрес зарегистрирован, письмо будет отправлено.');
    } catch (e) {
      setMessage(`Не удалось запросить письмо: ${e.message}`);
    } finally { setBusy(false); }
  };
  return { seconds, busy, message, resend };
}

function EmailIcon({ success }) {
  return <span className={'email-verification-icon ' + (success ? 'verified' : '')} aria-hidden="true">{success ? '✓' : '✉'}</span>;
}

function ResendButton({ email }) {
  const { seconds, busy, message, resend } = useResend(email);
  return <div className="email-resend">
    <button type="button" className="btn btn-outline" disabled={!resendPath || !email || busy || seconds > 0} onClick={resend}>
      {busy ? 'Отправляем…' : seconds ? `Отправить повторно через ${seconds} с` : 'Отправить письмо повторно'}
    </button>
    {!resendPath && <p className="email-verification-note">Повторная отправка станет доступна после подключения метода API подтверждения почты.</p>}
    {message && <p role="status" className="email-verification-note">{message}</p>}
  </div>;
}

export function EmailPending({ email, sent, onLogin }) {
  return <section className="section wrap email-verification-page">
    <div className="panel email-verification-panel">
      <EmailIcon />
      <h1>Подтвердите электронную почту</h1>
      {sent ? <p>Мы отправили письмо со ссылкой для подтверждения на указанный адрес. Перейдите по ссылке из письма, чтобы подтвердить email.</p>
        : <p>Регистрация прошла успешно. Для подтверждения почты требуется отправить письмо со ссылкой на указанный адрес.</p>}
      {email && <p className="email-verification-address"><span>Адрес электронной почты</span><strong>{email}</strong></p>}
      {!sent && <p className="email-verification-note" role="status">В этой версии сервер ещё не подтвердил отправку письма. После подключения отправки на Backend здесь появится уведомление об отправленном письме.</p>}
      <ResendButton email={email}/>
      <button type="button" className="btn btn-outline" onClick={onLogin}>Вернуться ко входу</button>
    </div>
  </section>;
}

export function EmailVerifyPage({ onCabinet, onRetry }) {
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const params = new URLSearchParams(window.location.hash.split('?')[1] || window.location.search.replace(/^\?/, ''));
  const token = params.get('token') || params.get('code') || '';
  const email = params.get('email') || '';
  useEffect(() => {
    if (!token || !verificationPath) { setState('error'); setError(!token ? 'В ссылке отсутствует код подтверждения.' : 'Подтверждение почты пока не подключено к серверу.'); return; }
    const controller = new AbortController();
    setState('loading');
    fetch(`${API_URL}/${verificationPath}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }), signal: controller.signal,
    }).then(async r => {
      if (!r.ok) { const data = await r.json().catch(() => null); throw new Error(data?.message || 'Ссылка могла устареть или уже использоваться.'); }
      if (!controller.signal.aborted) setState('success');
    }).catch(e => { if (!controller.signal.aborted) { setError(e.message); setState('error'); } });
    return () => controller.abort();
  }, [token]);
  return <section className="section wrap email-verification-page"><div className="panel email-verification-panel">
    <EmailIcon success={state === 'success'}/>
    {state === 'loading' ? <><h1>Подтверждаем электронную почту…</h1><p>Проверяем ссылку.</p></>
      : state === 'success' ? <><h1>Email успешно подтверждён</h1><p>Теперь можно продолжить работу с личным кабинетом.</p><button className="btn btn-dark" onClick={onCabinet}>Перейти в личный кабинет</button></>
      : <><h1>Не удалось подтвердить email</h1><p>Ссылка могла устареть или быть использована ранее.</p><p role="alert" className="email-verification-note">{error}</p>
        {email ? <ResendButton email={email}/> : <><p className="email-verification-note">Чтобы запросить новое письмо, укажите свой адрес электронной почты.</p><button className="btn btn-outline" onClick={onRetry}>Перейти ко входу</button></>}
      </>}
  </div></section>;
}


export function GroomerActivatePage({ onLogin }) {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!token) { setError('В ссылке отсутствует токен приглашения.'); return; }
    if (password.length < 8) { setError('Пароль должен содержать минимум 8 символов.'); return; }
    if (password !== confirm) { setError('Пароли не совпадают.'); return; }
    setBusy(true);
    try { await sendJson('Groomers/activate', { token, password }); setSuccess(true); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <section className="section wrap email-verification-page"><div className="panel email-verification-panel">
    <EmailIcon success={success}/>
    {success ? <><h1>Аккаунт мастера активирован</h1><p>Теперь можно войти в кабинет мастера с указанным паролем.</p><button className="btn btn-dark" onClick={onLogin}>Перейти ко входу</button></> : <><h1>Активация аккаунта мастера</h1><p>Создайте пароль для входа в систему.</p><form onSubmit={submit}>
      <label>Пароль<input type="password" required minLength={8} maxLength={100} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
      <label>Повторите пароль<input type="password" required minLength={8} maxLength={100} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>
      {error&&<p role="alert" className="field-error">{error}</p>}
      <button className="btn btn-dark" disabled={busy||!token}>{busy?'Активируем…':'Активировать аккаунт'}</button>
    </form></>}
  </div></section>;
}
