import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { formatNumber } from '../../utils/format.js';

const LOOK = 'border-line bg-surface block rounded-lg border p-4';

export default function StatCard({ label, value, to }) {
  const { i18n } = useTranslation();
  const content = (
    <>
      <span className="text-muted block">{label}</span>
      <span className="block text-2xl font-bold">{formatNumber(value, i18n.language)}</span>
    </>
  );
  return to ? (
    <Link to={to} className={`${LOOK} hover:border-brand`}>{content}</Link>
  ) : (
    <div className={LOOK}>{content}</div>
  );
}
