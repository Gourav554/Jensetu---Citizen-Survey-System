import { useTranslation } from 'react-i18next';
import Button from './Button.jsx';

export default function Pagination({ meta, onPage }) {
  const { t } = useTranslation();
  if (meta.pages <= 1) return null;
  return (
    <nav
      aria-label={t('pagination.label')}
      className="border-line flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3"
    >
      <p className="text-muted">{t('pagination.summary', meta)}</p>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
          {t('pagination.previous')}
        </Button>
        <Button variant="secondary" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>
          {t('pagination.next')}
        </Button>
      </div>
    </nav>
  );
}
