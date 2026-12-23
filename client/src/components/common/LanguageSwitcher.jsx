import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import useLanguage from '../../hooks/useLanguage.js';
import { LANGUAGES } from '../../i18n/index.js';

export default function LanguageSwitcher() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  return (
    <label className="hover:bg-brand/10 flex min-h-11 items-center gap-2 rounded-md px-2">
      <Languages size={20} className="hidden sm:block" aria-hidden="true" />
      <span className="sr-only">{t('language.label')}</span>
      <select
        className="bg-surface text-ink h-9 rounded font-semibold"
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
      >
        {LANGUAGES.map(({ code, name }) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
