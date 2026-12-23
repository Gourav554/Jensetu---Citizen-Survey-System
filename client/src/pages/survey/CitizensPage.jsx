import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import OfficerSelect from '../../components/common/OfficerSelect.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import SearchableTable from '../../components/common/SearchableTable.jsx';
import SelectField from '../../components/forms/SelectField.jsx';
import Button from '../../components/ui/Button.jsx';
import TextLink from '../../components/ui/TextLink.jsx';
import { homePath, useAuth } from '../../context/authContext.js';
import useFilterParams, { activeFilters } from '../../hooks/useFilterParams.js';
import { listCitizens } from '../../services/surveyService.js';
import { OPTIONS } from '../../utils/surveyForm.js';

const FILTERS = { search: '', employmentCategory: '', education: '', officer: '' };

export default function CitizensPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const state = useFilterParams(FILTERS);
  const { filters, change } = state;
  const home = homePath(user);
  const isAdministrator = user.role === 'ADMINISTRATOR';

  const select = (name) => (
    <SelectField
      enumName={name}
      options={OPTIONS[name]}
      blank={t('surveys.any')}
      className="min-w-40"
      label={t(`citizen.fields.${name}`)}
      value={filters[name]}
      onChange={(event) => change({ [name]: event.target.value })}
    />
  );

  return (
    <>
      <PageHeader title={isAdministrator ? t('nav.citizensHouseholds') : t('nav.citizens')}>
        <Button as={Link} to={`${home}/citizens/new`}>{t('surveys.add')}</Button>
      </PageHeader>
      <SearchableTable
        load={listCitizens}
        params={activeFilters(filters)}
        state={state}
        caption={t('nav.citizens')}
        searchHint={t('citizens.searchHint')}
        empty={t('citizens.empty')}
        filter={
          <>
            {select('employmentCategory')}
            {select('education')}
            {isAdministrator && (
              <OfficerSelect
                className="min-w-44"
                blank={t('surveys.any')}
                value={filters.officer}
                onChange={(event) => change({ officer: event.target.value })}
              />
            )}
          </>
        }
        columns={[
          {
            key: 'name',
            label: t('citizen.fields.fullName'),
            render: (citizen) => (
              <div>
                <TextLink as={Link} to={`${home}/citizens/${citizen._id}`}>{citizen.fullName}</TextLink>
                <span className="text-muted block text-sm">{citizen.citizenId}</span>
              </div>
            ),
          },
          { key: 'age', label: t('citizen.fields.age'), render: (c) => c.currentAge ?? '–' },
          { key: 'gender', label: t('citizen.fields.gender'), render: (c) => (c.gender ? t(`enums.gender.${c.gender}`) : '–') },
          {
            key: 'employment',
            label: t('citizen.fields.employmentCategory'),
            render: (c) => (c.employmentCategory ? t(`enums.employmentCategory.${c.employmentCategory}`) : '–'),
          },
          {
            key: 'household',
            label: t('citizen.fields.household'),
            render: (citizen) => (
              <div>
                <TextLink as={Link} to={`${home}/households/${citizen.household?._id}`}>
                  {citizen.household?.familyHeadName}
                </TextLink>
                <span className="text-muted block text-sm">
                  {[citizen.household?.houseNumber, citizen.household?.locality].filter(Boolean).join(', ')}
                </span>
              </div>
            ),
          },
        ]}
      />
    </>
  );
}
