import { useTranslation } from 'react-i18next';
import Badge from '../ui/Badge.jsx';

const TONES = { ACTIVE: 'good', PENDING: 'wait', REJECTED: 'bad', INACTIVE: 'plain' };

export function AccountStatusBadge({ status }) {
  const { t } = useTranslation();
  return <Badge tone={TONES[status]}>{t(`enums.accountStatus.${status}`)}</Badge>;
}
