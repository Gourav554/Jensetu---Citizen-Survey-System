import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

const itemClass = (collapsed) => ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-md border-l-4 px-3 font-semibold ${
    isActive ? 'border-accent bg-white/15' : 'border-transparent hover:bg-white/10'
  } ${collapsed ? 'lg:justify-center lg:px-0 lg:pr-1' : ''}`;

// groups: [{ labelKey, items: [{ to, labelKey, icon, end }] }].
// open: shown over the page on phones and tablets. collapsed: only icons on wide screens.
export default function Sidebar({ groups, open, collapsed = false, onNavigate }) {
  const { t } = useTranslation();
  const hiddenWhenCollapsed = collapsed ? 'lg:sr-only' : '';
  return (
    <nav
      id="main-navigation"
      aria-label={t('nav.main')}
      className={`shell border-line fixed top-15 bottom-0 left-0 z-20 w-72 max-w-[85vw] overflow-y-auto border-r p-3 [scrollbar-color:var(--control)_transparent] [scrollbar-width:thin] lg:sticky lg:block lg:h-[calc(100dvh-3.75rem)] lg:w-auto print:hidden ${open ? '' : 'hidden'}`}
    >
      {groups.map(({ labelKey, items }) => (
        <div key={labelKey} className="mb-4">
          <h2 className={`text-muted px-3 pb-1 text-sm ${hiddenWhenCollapsed}`}>{t(labelKey)}</h2>
          <ul className="space-y-0.5">
            {items.map(({ to, labelKey: itemKey, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={itemClass(collapsed)}
                  onClick={onNavigate}
                  title={collapsed ? t(itemKey) : undefined}
                >
                  <Icon size={20} className="shrink-0" aria-hidden="true" />
                  <span className={hiddenWhenCollapsed}>{t(itemKey)}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
