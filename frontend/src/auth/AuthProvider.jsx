import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { configureApiClient } from '@/api/client';
import { fetchProfile, login } from '@/api/endpoints';
import { AuthContext } from './context';
import { clearSession, dropLegacySession, msUntilExpiry, readSession, writeSession } from './session';

// localStorage is the single source of the token: signIn/signOut write it before
// updating React state, so requests started by children always see the current value.
configureApiClient({ getToken: () => readSession()?.token ?? null });

// setTimeout overflows above ~24.8 days; the JWT lives for an hour, so this is a cap only.
const MAX_TIMER = 2 ** 31 - 1;

function initialSession() {
  dropLegacySession();
  return readSession();
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState(initialSession);
  const [notice, setNotice] = useState('');

  const signOut = useCallback(
    (reason = '') => {
      clearSession();
      setSession(null);
      setNotice(reason);
      queryClient.clear();
    },
    [queryClient],
  );

  useEffect(() => {
    configureApiClient({ onUnauthorized: () => signOut('Сессия завершена. Войдите снова.') });
  }, [signOut]);

  useEffect(() => {
    if (!session) return undefined;
    const timer = setTimeout(
      () => signOut('Время сессии истекло. Войдите снова.'),
      Math.min(msUntilExpiry(session), MAX_TIMER),
    );
    return () => clearTimeout(timer);
  }, [session, signOut]);

  const profile = useQuery({
    queryKey: ['profile', session?.role, session?.token],
    queryFn: ({ signal }) => fetchProfile(session.role, signal),
    enabled: Boolean(session),
    staleTime: Infinity,
  });

  const signIn = useCallback(
    async (credentials) => {
      const result = await login(credentials);
      queryClient.clear();
      writeSession(result);
      setNotice('');
      setSession(result);
      return result;
    },
    [queryClient],
  );

  const value = useMemo(() => {
    let status = 'anonymous';
    if (session) status = profile.isSuccess ? 'ready' : profile.isError ? 'error' : 'loading';
    return {
      status,
      role: session?.role ?? null,
      user: profile.data ?? null,
      profileError: profile.error,
      retryProfile: profile.refetch,
      notice,
      clearNotice: () => setNotice(''),
      signIn,
      signOut,
    };
  }, [session, profile.isSuccess, profile.isError, profile.data, profile.error, profile.refetch, notice, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
