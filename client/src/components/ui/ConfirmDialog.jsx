import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorText } from '../../utils/format.js';
import Alert from '../feedback/Alert.jsx';
import Field from '../forms/Field.jsx';
import Button from './Button.jsx';
import Dialog from './Dialog.jsx';

// onConfirm(reason) returns a promise. If it fails, the dialog stays open and says why.
// reason: 'optional' or 'required' asks for one, labelled reasonLabel.
export default function ConfirmDialog({
  title,
  detail,
  confirmLabel,
  danger,
  reason: reasonMode,
  reasonLabel,
  onConfirm,
  onClose,
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [reasonMissing, setReasonMissing] = useState(false);

  async function confirm() {
    if (reasonMode === 'required' && !reason.trim()) {
      setReasonMissing(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onConfirm(reason.trim());
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }

  return (
    <Dialog title={title} onClose={() => !busy && onClose()}>
      <div className="space-y-5">
        <p>{detail}</p>
        {reasonMode && (
          <Field
            as="textarea"
            rows={3}
            maxLength={500}
            optional={reasonMode === 'optional'}
            error={reasonMissing ? 'REQUIRED' : undefined}
            label={reasonLabel ?? t('users.reason')}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonMissing(false);
            }}
          />
        )}
        {error && <Alert kind="error">{errorText(t, error)}</Alert>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={confirm} disabled={busy}>
            {busy ? t('form.working') : confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
