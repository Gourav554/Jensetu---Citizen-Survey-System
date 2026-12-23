import { useTranslation } from 'react-i18next';
import { OPTIONS } from '../../utils/surveyForm.js';
import Field from '../forms/Field.jsx';
import SelectField from '../forms/SelectField.jsx';

// The fields of one person. bind(name) returns the props of a field, as from useForm.
export default function MemberFields({ bind, isHead = false }) {
  const { t } = useTranslation();
  const choice = (name, extra) => (
    <SelectField
      {...bind(name)}
      {...extra}
      enumName={name}
      disabled={isHead && name === 'relationship'}
      // Member 1 is the head; nobody else can be.
      options={name === 'relationship' && !isHead ? OPTIONS[name].filter((o) => o !== 'HEAD') : OPTIONS[name]}
      label={t(`citizen.fields.${name}`)}
    />
  );
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field {...bind('fullName')} disabled={isHead} className="sm:col-span-2" label={t('citizen.fields.fullName')} maxLength={100} />
      <Field {...bind('age')} type="number" inputMode="numeric" min={0} max={130} label={t('citizen.fields.age')} />
      {choice('gender')}
      {choice('relationship')}
      {choice('education')}
      {choice('employmentCategory')}
      {choice('category', { optional: true, blank: t('surveys.any') })}
    </div>
  );
}
