import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

// compact: only the logo on phones, where the header also holds menus.
export default function Brand({ compact = false }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className="flex min-h-11 items-center gap-2.5 text-xl font-bold">
      <img src="/favicon.svg" alt="" width="32" height="32" />
      <span className={compact ? 'sr-only sm:not-sr-only' : undefined}>{t('app.name')}</span>
    </Link>
  );
}
