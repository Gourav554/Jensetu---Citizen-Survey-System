import { useTranslation } from 'react-i18next';

export default function PageHeader({ title, detail, children }) {
  const { t } = useTranslation();
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <title>{`${title} · ${t('app.name')}`}</title>
      <div>
        <h1 className="text-2xl font-bold wrap-anywhere sm:text-3xl">{title}</h1>
        {detail && <p className="text-muted mt-1 max-w-prose">{detail}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}
