import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ToastContext } from './toastContext.js';

const VISIBLE_MS = 6000;

export default function ToastProvider({ children }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (text, kind = 'success') => {
      nextId.current += 1;
      const id = nextId.current;
      setToasts((current) => [...current.slice(-2), { id, text, kind }]);
      setTimeout(() => dismiss(id), VISIBLE_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext value={notify}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:left-auto sm:items-end"
      >
        {toasts.map(({ id, text, kind }) => {
          const Icon = kind === 'error' ? CircleAlert : CircleCheck;
          return (
            <div
              key={id}
              className="border-line bg-surface pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg border py-1 pr-1 pl-4 shadow-lg"
            >
              <Icon
                size={20}
                className={`shrink-0 ${kind === 'error' ? 'text-bad' : 'text-good'}`}
                aria-hidden="true"
              />
              <p className="flex-1 py-2">{text}</p>
              <button
                type="button"
                onClick={() => dismiss(id)}
                aria-label={t('actions.dismiss')}
                className="flex size-11 shrink-0 items-center justify-center rounded-md"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext>
  );
}
