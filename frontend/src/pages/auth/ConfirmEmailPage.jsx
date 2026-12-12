import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { confirmEmail } from '@/api/endpoints';
import { ResendConfirmation } from '@/features/auth/ResendConfirmation';
import { ButtonLink } from '@/ui/Button';
import { Spinner } from '@/ui/QueryState';

/** Target of the link from the registration email: /verify-email?token=... (also /confirm-email). */
export function ConfirmEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');

  // A query (not a mutation) so the one-time token is sent once even under StrictMode.
  const confirmation = useQuery({
    queryKey: ['confirm-email', token],
    queryFn: () => confirmEmail(token),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  let content;
  if (!token) content = <p className="alert alert-error">В ссылке нет кода подтверждения. Откройте ссылку из письма целиком.</p>;
  else if (confirmation.isPending) content = <Spinner label="Подтверждаем почту…" />;
  else if (confirmation.isError) content = <p className="alert alert-error">{confirmation.error.message}</p>;
  else content = <p className="alert alert-success">{confirmation.data?.message ?? 'Почта подтверждена.'}</p>;

  const failed = !token || confirmation.isError;

  return (
    <div className="container page auth-page">
      <div className="card auth-card">
        <h1>Подтверждение почты</h1>
        {content}
        {confirmation.isSuccess && <ButtonLink to="/login">Войти</ButtonLink>}
        {failed && (
          <>
            <p className="muted">Укажите почту, на которую регистрировались, и мы пришлём новую ссылку.</p>
            <ResendConfirmation />
          </>
        )}
      </div>
    </div>
  );
}
