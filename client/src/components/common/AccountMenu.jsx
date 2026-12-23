import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { homePath, useAuth } from '../../context/authContext.js';
import { useToast } from '../../context/toastContext.js';
import { errorText } from '../../utils/format.js';
import Button from '../ui/Button.jsx';

export default function AccountMenu() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const notify = useToast();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await logout();
    } catch (error) {
      notify(errorText(t, error), 'error');
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        to={`${homePath(user)}/profile`}
        title={t('nav.profile')}
        className="hover:bg-brand/10 hidden max-w-48 rounded-md px-2 py-1 text-right leading-tight md:block"
      >
        <span className="block truncate font-semibold">{user.fullName}</span>
        <span className="text-muted text-sm">{t(`enums.role.${user.role}`)}</span>
      </Link>
      <Button
        variant="quiet"
        iconOnly
        onClick={signOut}
        disabled={busy}
        aria-label={t('auth.signOut')}
        title={t('auth.signOut')}
      >
        <LogOut size={20} aria-hidden="true" />
      </Button>
    </div>
  );
}
