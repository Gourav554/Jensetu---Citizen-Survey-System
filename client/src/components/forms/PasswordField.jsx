import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Field from './Field.jsx';

export default function PasswordField(props) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-md"
          onClick={() => setVisible((shown) => !shown)}
          aria-label={t(visible ? 'form.hidePassword' : 'form.showPassword')}
        >
          <Icon size={20} aria-hidden="true" />
        </button>
      }
    />
  );
}
