import { createContext, useContext } from 'react';
import { roles } from '@/api/endpoints';

export const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}

export const homePathFor = (role) =>
  role === roles.admin ? '/admin' : role === roles.groomer ? '/groomer' : '/account';
