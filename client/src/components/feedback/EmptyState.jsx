import { Inbox } from 'lucide-react';

export default function EmptyState({ children }) {
  return (
    <div className="text-muted flex flex-col items-center gap-3 px-5 py-10 text-center">
      <Inbox size={32} strokeWidth={1.5} aria-hidden="true" />
      <p className="max-w-prose">{children}</p>
    </div>
  );
}
