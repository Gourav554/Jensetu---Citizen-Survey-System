import { CircleAlert, CircleCheck, LoaderCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import useHealth from '../../hooks/useHealth.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const LOOKS = {
  checking: { Icon: LoaderCircle, tone: 'text-muted motion-safe:animate-spin' },
  ok: { Icon: CircleCheck, tone: 'text-good' },
  degraded: { Icon: CircleAlert, tone: 'text-bad' },
  offline: { Icon: CircleAlert, tone: 'text-bad' },
};

export default function ServiceStatus() {
  const { t } = useTranslation();
  const { status, recheck } = useHealth();
  const { Icon, tone } = LOOKS[status] ?? LOOKS.offline;
  return (
    <Card className="flex flex-wrap items-center gap-x-4 gap-y-3" aria-label={t('health.label')}>
      <Icon className={`shrink-0 ${tone}`} size={28} aria-hidden="true" />
      <div className="min-w-48 flex-1" role="status">
        <p className="font-semibold">{t(`health.${status}.title`)}</p>
        <p className="text-muted">{t(`health.${status}.detail`)}</p>
      </div>
      <Button variant="secondary" onClick={recheck} disabled={status === 'checking'}>
        <RefreshCw size={18} aria-hidden="true" />
        {t('health.recheck')}
      </Button>
    </Card>
  );
}
