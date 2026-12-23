import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useMatches } from 'react-router-dom';

// Built from each route's handle.crumb, a translation key.
export default function Breadcrumbs() {
  const { t } = useTranslation();
  const crumbs = useMatches().filter((match) => match.handle?.crumb);
  if (crumbs.length < 2) return null;
  return (
    <nav aria-label={t('nav.breadcrumbs')} className="mb-3">
      <ol className="text-muted flex flex-wrap items-center gap-1">
        {crumbs.map(({ id, pathname, handle }, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <li key={id} className="flex items-center gap-1">
              {index > 0 && <ChevronRight size={16} aria-hidden="true" />}
              {isLast ? (
                <span aria-current="page">{t(handle.crumb)}</span>
              ) : (
                <Link to={pathname} className="hover:text-ink underline underline-offset-4">
                  {t(handle.crumb)}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
