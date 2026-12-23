const TONES = {
  good: 'border-good text-good',
  bad: 'border-bad text-bad',
  wait: 'border-wait text-wait',
  plain: 'border-control text-muted',
};

export default function Badge({ tone = 'plain', children }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 text-sm font-semibold whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  );
}
