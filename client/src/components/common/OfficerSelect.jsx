import { useTranslation } from 'react-i18next';
import useQuery from '../../hooks/useQuery.js';
import { listAllOfficers } from '../../services/surveyService.js';
import Field from '../forms/Field.jsx';

// Chooses a survey officer. Administrators only. filter(officer): which ones to offer.
export default function OfficerSelect({ blank, filter = () => true, ...field }) {
  const { t } = useTranslation();
  const { data: officers = [] } = useQuery(listAllOfficers);
  return (
    <Field {...field} as="select" label={t('household.fields.surveyOfficer')}>
      <option value="">{blank ?? t('form.choose')}</option>
      {officers.filter(filter).map((officer) => (
        <option key={officer._id} value={officer._id}>{`${officer.fullName} (${officer.userId})`}</option>
      ))}
    </Field>
  );
}
