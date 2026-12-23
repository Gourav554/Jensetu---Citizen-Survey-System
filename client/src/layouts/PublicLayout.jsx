import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import Brand from '../components/common/Brand.jsx';
import LanguageSwitcher from '../components/common/LanguageSwitcher.jsx';
import SkipLink from '../components/common/SkipLink.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';

// For pages that need no sign-in. Pass children to use it outside a route's Outlet.
export default function PublicLayout({ children }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="shell border-accent border-b-2">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Brand />
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 outline-none sm:px-6 sm:py-16">
        {children ?? <Outlet />}
      </main>
      <footer className="shell">
        <p className="mx-auto max-w-6xl px-4 py-5 sm:px-6">{t('app.fullName')}</p>
      </footer>
    </div>
  );
}
