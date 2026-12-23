import { useId } from 'react';
import { useTranslation } from 'react-i18next';

const CONTROL =
  'bg-surface text-ink w-full rounded-md border px-3 min-h-11 disabled:opacity-60 placeholder:text-muted';

// A labelled control with its hint and error. `error` is a fieldErrors.<code> key.
// as: input | select | textarea. `trailing` sits inside the control's right edge.
export default function Field({
  label,
  error,
  hint,
  optional = false,
  as: Control = 'input',
  trailing,
  className = '',
  ...control
}) {
  const { t } = useTranslation();
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ? t([`fieldErrors.${error}`, 'fieldErrors.INVALID']) : hint;
  const look = [
    CONTROL,
    error ? 'border-bad' : 'border-control',
    trailing && 'pr-12',
    Control === 'textarea' && 'py-2',
  ];
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
        {optional && <span className="text-muted font-normal"> ({t('form.optional')})</span>}
      </label>
      <div className="relative">
        <Control
          {...control}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? noteId : undefined}
          className={look.filter(Boolean).join(' ')}
        />
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center">{trailing}</div>}
      </div>
      {note && (
        <p id={noteId} className={`mt-1 ${error ? 'text-bad' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
