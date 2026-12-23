import { useTranslation } from 'react-i18next';
import Field from './Field.jsx';

// A drop-down of stored values, labelled from enums.<name> in the locale files.
export default function SelectField({ enumName, options, blank, ...field }) {
  const { t } = useTranslation();
  return (
    <Field {...field} as="select">
      <option value="">{blank ?? t('form.choose')}</option>
      {options.map((value) => (
        <option key={value} value={value}>
          {t(`enums.${enumName}.${value}`)}
        </option>
      ))}
    </Field>
  );
}
