import { CircleAlert, CircleCheck, Info } from 'lucide-react';

const LOOKS = {
  error: { Icon: CircleAlert, tone: 'border-bad', icon: 'text-bad' },
  success: { Icon: CircleCheck, tone: 'border-good', icon: 'text-good' },
  info: { Icon: Info, tone: 'border-brand', icon: 'text-brand' },
};

export default function Alert({ kind = 'info', children }) {
  const { Icon, tone, icon } = LOOKS[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-md border p-3 ${tone}`}>
      <Icon size={20} className={`mt-0.5 shrink-0 ${icon}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
