import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/authContext.js';
import { changeLanguage } from '../i18n/index.js';

// Applies a language at once and, when signed in, remembers it on the account.
export default function useLanguage() {
  const { i18n } = useTranslation();
  const { user, updateProfile } = useAuth();

  function setLanguage(code) {
    changeLanguage(code);
    // The choice is already applied and kept in this browser, so a failed save needs no message.
    if (user) updateProfile({ preferredLanguage: code }).catch(() => {});
  }

  return { language: i18n.language, setLanguage };
}
