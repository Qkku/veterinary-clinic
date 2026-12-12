import { useEffect, useState } from 'react';
import { resendConfirmation } from '@/api/endpoints';
import { useApiMutation } from '@/api/hooks';
import { validateEmail } from '@/lib/validation';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/form';
import { Notice } from '@/ui/QueryState';

// The server ignores repeats within a minute, so the button waits as long.
const COOLDOWN_SECONDS = 60;

/**
 * Asks the server to send the confirmation email again. Without an `email` prop it shows an input.
 * `waitFirst` starts with the cooldown running: right after registration the server would ignore a resend.
 */
export function ResendConfirmation({ email: knownEmail, waitFirst = false }) {
  const [email, setEmail] = useState(knownEmail ?? '');
  const [emailError, setEmailError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(waitFirst ? COOLDOWN_SECONDS : 0);
  const mutation = useApiMutation(resendConfirmation, {
    onSuccess: () => setSecondsLeft(COOLDOWN_SECONDS),
  });

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  function send() {
    const invalid = validateEmail(email);
    setEmailError(invalid);
    if (!invalid) mutation.mutate(email.trim());
  }

  return (
    <div className="resend-confirmation">
      {!knownEmail && (
        <Field label="Email" error={emailError}>
          {(props) => (
            <input {...props} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </Field>
      )}
      <Notice message={mutation.data?.message} />
      <Notice message={mutation.error?.message} kind="error" />
      <Button variant="secondary" onClick={send} disabled={mutation.isPending || secondsLeft > 0}>
        {mutation.isPending
          ? 'Отправляем…'
          : secondsLeft > 0
            ? `Отправить ещё раз через ${secondsLeft} с`
            : 'Отправить письмо ещё раз'}
      </Button>
    </div>
  );
}
