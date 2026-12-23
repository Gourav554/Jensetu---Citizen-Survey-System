import { useTranslation } from 'react-i18next';
import useQuery from '../../hooks/useQuery.js';
import { listAllOfficers } from '../../services/surveyService.js';
import Field from '../forms/Field.jsx';

// Administrators choose which officer a household belongs to; officers always own theirs.
function OfficerField(field) {
  const { t } = useTranslation();
  const { data: officers = [] } = useQuery(listAllOfficers);
  return (
    <Field {...field} as="select" label={t('household.fields.surveyOfficer')}>
      <option value="">{t('form.choose')}</option>
      {officers.map((officer) => (
        <option key={officer._id} value={officer._id}>{`${officer.fullName} (${officer.userId})`}</option>
      ))}
    </Field>
  );
}

// bind: from useForm.
export default function HouseholdFields({ bind, choosesOfficer }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field {...bind('familyHeadName')} label={t('household.fields.familyHeadName')} maxLength={100} />
      <Field {...bind('houseNumber')} label={t('household.fields.houseNumber')} maxLength={50} />
      <Field {...bind('locality')} label={t('household.fields.locality')} maxLength={150} />
      {choosesOfficer && <OfficerField {...bind('surveyOfficer')} />}
    </div>
  );
}
