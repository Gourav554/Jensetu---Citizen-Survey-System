// rows: [{ name, value, color }]
export default function ChartTooltip({ title, rows }) {
  return (
    <div className="border-line bg-surface rounded-md border px-3 py-2 shadow-lg">
      <p className="text-muted text-sm">{title}</p>
      {rows.map(({ name, value, color }) => (
        <p key={name} className="flex items-center gap-2">
          <span className="h-0.5 w-3" style={{ background: color }} aria-hidden="true" />
          <span className="font-semibold tabular-nums">{value}</span>
          <span className="text-muted">{name}</span>
        </p>
      ))}
    </div>
  );
}
