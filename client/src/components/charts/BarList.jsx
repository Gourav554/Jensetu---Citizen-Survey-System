import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { formatNumber } from '../../utils/format.js';

// Horizontal bars with their names and values in text, so they need no separate table.
// rows: [{ key, label, value, detail?, to? }]. scale: 'total' compares with the sum, 'largest' with
// the longest bar, or a number to compare with.
export default function BarList({ rows, scale = 'largest', empty }) {
  const { t, i18n } = useTranslation();
  const values = rows.map(({ value }) => value);
  const whole = {
    total: values.reduce((sum, value) => sum + value, 0),
    largest: Math.max(0, ...values),
  }[scale] ?? scale;
  if (rows.length === 0) return <p className="text-muted">{empty ?? t('states.empty')}</p>;
  return (
    <ul className="-mr-2 max-h-96 space-y-1 overflow-y-auto pr-2">
      {rows.map(({ key, label, value, detail, to }) => {
        const content = (
          <>
            <span className="flex items-baseline justify-between gap-4">
              <span className="min-w-0 wrap-anywhere">{label}</span>
              <span className="shrink-0">
                <span className="font-semibold tabular-nums">{formatNumber(value, i18n.language)}</span>
                {detail && <span className="text-muted ml-2 text-sm tabular-nums">{detail}</span>}
              </span>
            </span>
            <span className="mt-1 block h-2" aria-hidden="true">
              {value > 0 && (
                <span
                  className="bg-chart-1 block h-full min-w-1 rounded-r"
                  style={{ width: `${Math.min(100, (value / whole) * 100)}%` }}
                />
              )}
            </span>
          </>
        );
        return (
          <li key={key}>
            {to ? (
              <Link to={to} className="hover:bg-brand/10 -mx-2 block rounded-md px-2 py-1.5">{content}</Link>
            ) : (
              <div className="py-1.5">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
