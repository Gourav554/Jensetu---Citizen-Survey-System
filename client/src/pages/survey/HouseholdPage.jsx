import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import QueryView from '../../components/feedback/QueryView.jsx';
import MemberDialog from '../../components/survey/MemberDialog.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import DetailList from '../../components/ui/DetailList.jsx';
import TextLink from '../../components/ui/TextLink.jsx';
import { homePath, useAuth } from '../../context/authContext.js';
import { useToast } from '../../context/toastContext.js';
import useQuery from '../../hooks/useQuery.js';
import { addMember, deleteHousehold, getHousehold } from '../../services/surveyService.js';
import { formatDate } from '../../utils/format.js';

function Members({ household, onAdd }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const label = (name, value) => (value ? t(`enums.${name}.${value}`) : '–');
  return (
    <Card flush>
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-xl font-semibold">{t('surveys.members')}</h2>
          <p className="text-muted">{t('surveys.membersEntered', { count: household.members.length })}</p>
        </div>
        {household.permissions.edit && (
          <Button variant="secondary" onClick={onAdd}>{t('surveys.addCitizen')}</Button>
        )}
      </div>
      <DataTable
        caption={t('surveys.members')}
        items={household.members}
        empty={t('surveys.noMembers')}
        columns={[
          {
            key: 'name',
            label: t('citizen.fields.fullName'),
            render: (member) => (
              <div>
                <TextLink as={Link} to={`${homePath(user)}/citizens/${member._id}`}>{member.fullName}</TextLink>
                <span className="text-muted block text-sm">{member.citizenId}</span>
              </div>
            ),
          },
          { key: 'relationship', label: t('citizen.fields.relationship'), render: (m) => label('relationship', m.relationship) },
          { key: 'age', label: t('citizen.fields.age'), render: (m) => m.currentAge ?? '–' },
          { key: 'gender', label: t('citizen.fields.gender'), render: (m) => label('gender', m.gender) },
          { key: 'category', label: t('citizen.fields.category'), render: (m) => label('category', m.category) },
          { key: 'education', label: t('citizen.fields.education'), render: (m) => label('education', m.education) },
          { key: 'employment', label: t('citizen.fields.employmentCategory'), render: (m) => label('employmentCategory', m.employmentCategory) },
        ]}
      />
    </Card>
  );
}

function Details({ household, reload }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);
  const { permissions } = household;
  const home = homePath(user);

  async function addPerson(values) {
    await addMember(household._id, { ...values, revision: household.revision });
    notify(t('surveys.memberAdded'));
    setDialog(null);
    reload();
  }

  async function remove() {
    await deleteHousehold(household._id);
    notify(t('surveys.deleted', { id: household.householdId }));
    navigate(`${home}/citizens`, { replace: true });
  }

  return (
    <>
      <PageHeader title={household.familyHeadName} detail={household.householdId}>
        {permissions.edit && (
          <Button as={Link} variant="secondary" to={`${home}/households/${household._id}/edit`}>
            {t('actions.edit')}
          </Button>
        )}
        {permissions.remove && (
          <Button variant="secondary" onClick={() => setDialog('delete')}>{t('actions.delete')}</Button>
        )}
      </PageHeader>
      <div className="space-y-6">
        <Members household={household} onAdd={() => setDialog('add')} />
        <Card>
          <h2 className="mb-2 text-xl font-semibold">{t('surveys.details')}</h2>
          <DetailList
            items={[
              [t('household.fields.locality'), household.locality],
              [t('household.fields.houseNumber'), household.houseNumber],
              [t('household.fields.numberOfPeople'), household.numberOfPeople],
              [t('household.fields.surveyOfficer'), household.surveyOfficer?.fullName],
              [t('household.fields.surveyDate'), formatDate(household.surveyDate, i18n.language)],
            ]}
          />
        </Card>
      </div>
      {dialog === 'add' && (
        <MemberDialog title={t('surveys.addCitizen')} onSave={addPerson} onClose={() => setDialog(null)} />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          danger
          title={t('surveys.deleteTitle', { name: household.familyHeadName })}
          detail={t('surveys.deleteDetail', { count: household.members.length })}
          confirmLabel={t('actions.delete')}
          onConfirm={remove}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

export default function HouseholdPage() {
  const { id } = useParams();
  const query = useQuery(getHousehold, { id });
  return (
    <QueryView query={query}>{(household) => <Details household={household} reload={query.reload} />}</QueryView>
  );
}
