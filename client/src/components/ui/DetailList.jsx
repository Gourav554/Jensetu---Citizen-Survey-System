// items: [[label, value], …]
export default function DetailList({ items }) {
  return (
    <dl className="divide-line divide-y">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
          <dt className="text-muted">{label}</dt>
          <dd className="font-semibold wrap-anywhere">{value || '–'}</dd>
        </div>
      ))}
    </dl>
  );
}
