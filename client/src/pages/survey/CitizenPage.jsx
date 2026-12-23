import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import QueryView from '../../components/feedback/QueryView.jsx';
import MemberDialog from '../../components/survey/MemberDialog.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import DetailList from '../../components/ui/DetailList.jsx';
import TextLink from '../../components/ui/TextLink.jsx';
import { homePath, useAuth } from '../../context/authContext.js';
import { useToast } from '../../context/toastContext.js';
import useQuery from '../../hooks/useQuery.js';
import { deleteCitizen, getCitizen, updateCitizen } from '../../services/surveyService.js';

const CHOICES = ['relationship', 'gender', 'category', 'education', 'employmentCategory'];

function Details({ citizen, reload }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);
  const { household, permissions } = citizen;
  const householdPath = `${homePath(user)}/households/${household._id}`;

  async function save(values) {
    await updateCitizen(citizen._id, { ...values, revision: household.revision });
    notify(t('citizens.saved'));
    setDialog(null);
    reload();
  }

  async function remove() {
    await deleteCitizen(citizen._id);
    notify(t('citizens.deleted'));
    navigate(householdPath, { replace: true });
  }

  return (
    <>
      <PageHeader title={citizen.fullName} detail={citizen.citizenId}>
        {permissions.edit && (
          <>
            <Button onClick={() => setDialog('edit')}>{t('actions.edit')}</Button>
            <Button variant="secondary" onClick={() => setDialog('delete')}>
              {t('actions.delete')}
            </Button>
          </>
        )}
      </PageHeader>
      <div className="space-y-6">
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Card>
            <h2 className="mb-2 text-xl font-semibold">{t('citizens.personal')}</h2>
            <DetailList
              items={[
                [t('citizen.fields.age'), citizen.currentAge?.toString()],
                ...CHOICES.map((name) => [
                  t(`citizen.fields.${name}`),
                  citizen[name] && t(`enums.${name}.${citizen[name]}`),
                ]),
              ]}
            />
          </Card>
          <Card>
            <h2 className="mb-2 text-xl font-semibold">{t('citizen.fields.household')}</h2>
            <DetailList
              items={[
                [
                  t('household.fields.householdId'),
                  <TextLink key="household" as={Link} to={householdPath}>{household.householdId}</TextLink>,
                ],
                [t('household.fields.familyHeadName'), household.familyHeadName],
                [t('household.fields.houseNumber'), household.houseNumber],
                [t('household.fields.locality'), household.locality],
              ]}
            />
          </Card>
        </div>
      </div>
      {dialog === 'edit' && (
        <MemberDialog
          title={t('actions.editNamed', { name: citizen.fullName })}
          member={citizen}
          onSave={save}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          danger
          title={t('citizens.deleteTitle', { name: citizen.fullName })}
          detail={t('citizens.deleteDetail')}
          confirmLabel={t('actions.delete')}
          onConfirm={remove}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

export default function CitizenPage() {
  const { id } = useParams();
  const query = useQuery(getCitizen, { id });
  return (
    <QueryView query={query}>{(citizen) => <Details citizen={citizen} reload={query.reload} />}</QueryView>
  );
}
