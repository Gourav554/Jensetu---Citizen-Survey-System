import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

// status: loading | ready | unreachable. user is null when nobody is signed in.
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export const homePath = (user) => (user.role === 'ADMINISTRATOR' ? '/admin' : '/user');
