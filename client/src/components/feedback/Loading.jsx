import { LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Loading() {
  const { t } = useTranslation();
  return (
    <p role="status" className="text-muted flex items-center justify-center gap-3 p-10">
      <LoaderCircle size={22} className="motion-safe:animate-spin" aria-hidden="true" />
      {t('states.loading')}
    </p>
  );
}
