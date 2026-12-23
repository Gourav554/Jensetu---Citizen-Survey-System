import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatNumber, formatPercent } from '../../utils/format.js';
import ChartTooltip from './ChartTooltip.jsx';

// rows: [{ key, label, value, to }]. Each category keeps its colour whatever the filters. The last
// one, details not recorded yet, is grey. The legend carries every value.
export default function EmploymentChart({ rows, total }) {
  const { t, i18n } = useTranslation();
  const share = (value) => formatPercent(total ? Math.round((value / total) * 1000) / 10 : 0, i18n.language);
  const colored = rows.map((row, index) => ({
    ...row,
    color: row.key === 'UNKNOWN' ? 'var(--control)' : `var(--chart-${index + 1})`,
  }));
  const shown = colored.filter(({ value }) => value > 0);
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative mx-auto size-52 shrink-0" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}>
            <Pie
              data={shown.length > 0 ? shown : [{ key: 'none', value: 1, color: 'var(--line)' }]}
              dataKey="value"
              innerRadius="64%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              stroke="var(--surface)"
              strokeWidth={shown.length > 1 ? 2 : 0}
              isAnimationActive={false}
            >
              {(shown.length > 0 ? shown : [{ key: 'none', color: 'var(--line)' }]).map((row) => (
                <Cell key={row.key} fill={row.color} />
              ))}
            </Pie>
            {shown.length > 0 && (
              <Tooltip
                content={({ active, payload }) => {
                  const row = active && payload?.[0]?.payload;
                  if (!row) return null;
                  const value = `${formatNumber(row.value, i18n.language)} (${share(row.value)})`;
                  return <ChartTooltip title={row.label} rows={[{ name: '', value, color: row.color }]} />;
                }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold">{formatNumber(total, i18n.language)}</span>
          <span className="text-muted text-sm">{t('nav.citizens')}</span>
        </div>
      </div>
      <ul className="min-w-56 flex-1">
        {colored.map(({ key, label, value, color, to }) => {
          const content = (
            <>
              <span className="size-3 shrink-0 rounded-sm" style={{ background: color }} aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <span className="font-semibold tabular-nums">{formatNumber(value, i18n.language)}</span>
              <span className="text-muted w-14 text-right text-sm tabular-nums">{share(value)}</span>
            </>
          );
          const look = 'flex items-center gap-3 py-1';
          return (
            <li key={key}>
              {to ? <Link to={to} className={`${look} hover:text-brand`}>{content}</Link> : <div className={look}>{content}</div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
