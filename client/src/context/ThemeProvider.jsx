import { useCallback, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { readPreference, savePreference } from '../utils/storage.js';
import { ThemeContext } from './themeContext.js';

const STORAGE_KEY = 'jansetu.theme'; // also read by public/theme.js
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function subscribeToSystem(onChange) {
  systemDark.addEventListener('change', onChange);
  return () => systemDark.removeEventListener('change', onChange);
}

// preference: system | light | dark. theme: the one in use, light | dark.
export default function ThemeProvider({ children }) {
  const [preference, setChosen] = useState(() => readPreference(STORAGE_KEY) ?? 'system');
  const systemIsDark = useSyncExternalStore(subscribeToSystem, () => systemDark.matches);
  const systemTheme = systemIsDark ? 'dark' : 'light';
  const theme = preference === 'system' ? systemTheme : preference;

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const setPreference = useCallback((next) => {
    savePreference(STORAGE_KEY, next === 'system' ? null : next);
    setChosen(next);
  }, []);

  const toggleTheme = useCallback(
    () => setPreference(theme === 'dark' ? 'light' : 'dark'),
    [theme, setPreference],
  );

  const value = useMemo(
    () => ({ theme, preference, setPreference, toggleTheme }),
    [theme, preference, setPreference, toggleTheme],
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}
