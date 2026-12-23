import { useTranslation } from 'react-i18next';

// The first thing the keyboard reaches: past the menus, to the page itself.
export default function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#content"
      className="bg-surface text-brand sr-only rounded-md px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
    >
      {t('nav.skip')}
    </a>
  );
}
