import { useTranslation } from 'react-i18next';
import { errorText } from '../../utils/format.js';
import Alert from '../feedback/Alert.jsx';
import Button from '../ui/Button.jsx';

// Spread useForm's `form` onto this. Browser validation is off so that messages are translated.
export default function Form({ formRef, onSubmit, formError, submitting, submitLabel, onCancel, children }) {
  const { t } = useTranslation();
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <Alert kind="error">{errorText(t, formError)}</Alert>}
      {children}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? t('form.working') : submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            {t('actions.cancel')}
          </Button>
        )}
      </div>
    </form>
  );
}
