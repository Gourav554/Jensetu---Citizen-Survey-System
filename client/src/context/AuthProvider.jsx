import { useCallback, useEffect, useMemo, useState } from 'react';
import { changeLanguage } from '../i18n/index.js';
import { onSessionEnd } from '../services/apiClient.js';
import * as authService from '../services/authService.js';
import { AuthContext } from './authContext.js';

const SIGNED_OUT = { status: 'ready', user: null };

export default function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading', user: null });
  // Why the last session ended, shown on the sign-in page.
  const [notice, setNotice] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(
    () =>
      onSessionEnd((code) => {
        setSession(SIGNED_OUT);
        // UNAUTHORIZED only means nobody was signed in, which needs no explanation.
        if (code !== 'UNAUTHORIZED') setNotice(code);
      }),
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    authService.getMe({ signal: controller.signal }).then(
      (user) => setSession({ status: 'ready', user }),
      (error) => {
        // A 401 has already been handled above.
        if (controller.signal.aborted || error.status === 401) return;
        setSession({ status: 'unreachable', user: null });
      },
    );
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setSession({ status: 'loading', user: null });
    setAttempt((count) => count + 1);
  }, []);

  const login = useCallback(async (role, credentials) => {
    const user = await authService.login(role, credentials);
    setNotice(null);
    changeLanguage(user.preferredLanguage);
    setSession({ status: 'ready', user });
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setNotice(null);
    setSession(SIGNED_OUT);
  }, []);

  const updateProfile = useCallback(async (values) => {
    const user = await authService.updateMe(values);
    setSession({ status: 'ready', user });
  }, []);

  const value = useMemo(
    () => ({ ...session, notice, login, logout, retry, updateProfile }),
    [session, notice, login, logout, retry, updateProfile],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
