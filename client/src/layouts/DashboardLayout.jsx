import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import AccountMenu from '../components/common/AccountMenu.jsx';
import Brand from '../components/common/Brand.jsx';
import Breadcrumbs from '../components/common/Breadcrumbs.jsx';
import LanguageSwitcher from '../components/common/LanguageSwitcher.jsx';
import Sidebar from '../components/common/Sidebar.jsx';
import SkipLink from '../components/common/SkipLink.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import Button from '../components/ui/Button.jsx';

// The signed-in shell for both roles. navGroups: see Sidebar. actions: extra header content.
export default function DashboardLayout({ navGroups, actions }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const arrivedBy = useNavigationType();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const MenuIcon = menuOpen ? X : Menu;

  // A new page starts at its top. Going back keeps the place.
  useEffect(() => {
    if (arrivedBy !== 'POP') window.scrollTo(0, 0);
  }, [pathname, arrivedBy]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = ({ key }) => {
      if (key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <div
      className={`min-h-dvh lg:grid lg:grid-rows-[auto_1fr] print:block ${
        'lg:grid-cols-[16rem_minmax(0,1fr)]'
      }`}
    >
      <SkipLink />
      <header className="shell border-accent sticky top-0 z-30 flex h-15 items-center gap-2 border-b-2 px-4 lg:col-span-2 print:hidden">
        <Button
          ref={menuButton}
          variant="quiet"
          iconOnly
          className="lg:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          aria-label={t(menuOpen ? 'nav.closeMenu' : 'nav.openMenu')}
        >
          <MenuIcon size={22} aria-hidden="true" />
        </Button>
        <Brand compact />
        <div className="ml-auto flex items-center gap-1">
          <LanguageSwitcher />
          {/* On the narrowest phones the theme is changed in Settings. */}
          <div className="max-[23rem]:hidden">
            <ThemeToggle />
          </div>
          {actions}
          <AccountMenu />
        </div>
      </header>
      <Sidebar
        groups={navGroups}
        open={menuOpen}
        onNavigate={() => setMenuOpen(false)}
      />
      {menuOpen && (
        <div
          className="fixed inset-0 z-10 bg-black/50 lg:hidden"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      )}
      {/* While the menu covers it, the page behind cannot be reached with the keyboard. */}
      <main id="content" tabIndex={-1} inert={menuOpen} className="min-w-0 p-4 outline-none sm:p-6 lg:p-8 print:p-0">
        <Breadcrumbs />
        <Outlet />
      </main>
    </div>
  );
}
