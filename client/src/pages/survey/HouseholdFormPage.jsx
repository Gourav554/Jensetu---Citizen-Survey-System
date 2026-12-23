import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import Alert from '../../components/feedback/Alert.jsx';
import QueryView from '../../components/feedback/QueryView.jsx';
import Form from '../../components/forms/Form.jsx';
import HouseholdFields from '../../components/survey/HouseholdFields.jsx';
import MemberList from '../../components/survey/MemberList.jsx';
import Card from '../../components/ui/Card.jsx';
import TextLink from '../../components/ui/TextLink.jsx';
import { homePath, useAuth } from '../../context/authContext.js';
import { useToast } from '../../context/toastContext.js';
import useForm from '../../hooks/useForm.js';
import useQuery from '../../hooks/useQuery.js';
import { createHousehold, getHousehold, updateHousehold } from '../../services/surveyService.js';
import { householdToBody, householdToForm, withHead } from '../../utils/surveyForm.js';
import { required } from '../../utils/validators.js';

// Every member needs the details below, and the declared size must match the members listed.
const MEMBER_REQUIRED = ['fullName', 'age', 'gender', 'relationship', 'education', 'employmentCategory'];
function checkMembers({ members }) {
  const errors = {};
  members.forEach((member, index) => {
    for (const name of MEMBER_REQUIRED) {
      if (required(member[name])) errors[`members.${index}.${name}`] = 'REQUIRED';
    }
  });
  const heads = members.filter((member) => member.relationship === 'HEAD').length;
  if (heads === 0) errors.members = 'HEAD_REQUIRED';
  else if (heads > 1) errors.members = 'MULTIPLE_HEADS';
  return errors;
}

function HouseholdForm({ household }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [duplicate, setDuplicate] = useState(null);
  const choosesOfficer = user.role === 'ADMINISTRATOR';

  const { values, errors, setValue, bind, form } = useForm({
    initialValues: () => householdToForm(household),
    rules: {
      familyHeadName: required,
      houseNumber: required,
      locality: required,
      ...(choosesOfficer && { surveyOfficer: required }),
    },
    check: (current) => checkMembers(withHead(current)),
    onSubmit: async (current) => {
      setDuplicate(null);
      const body = householdToBody(withHead(current));
      try {
        const saved = household
          ? await updateHousehold(household._id, { ...body, revision: household.revision })
          : await createHousehold(body);
        notify(t('surveys.saved', { id: saved.householdId }));
        navigate(`${homePath(user)}/households/${saved._id}`, { replace: true });
      } catch (error) {
        if (error.code === 'DUPLICATE_HOUSEHOLD') setDuplicate(error.details?.[0]);
        throw error;
      }
    },
  });

  const shown = withHead(values);
  return (
    <Form {...form} submitLabel={t('surveys.save')} onCancel={() => navigate(-1)}>
      {duplicate?._id && (
        <Alert kind="error">
          {t('surveys.duplicateFound', { name: duplicate.familyHeadName })}{' '}
          <TextLink as={Link} to={`${homePath(user)}/households/${duplicate._id}`}>
            {t('surveys.openExisting')}
          </TextLink>
        </Alert>
      )}
      <Card>
        <h2 className="mb-4 text-xl font-semibold">{t('citizen.fields.household')}</h2>
        <HouseholdFields bind={bind} choosesOfficer={choosesOfficer} />
      </Card>
      <MemberList
        members={shown.members}
        errors={errors}
        onChange={(members, errorKey) => setValue('members', members, errorKey)}
      />
    </Form>
  );
}

function EditHousehold({ id }) {
  const { t } = useTranslation();
  const query = useQuery(getHousehold, { id });
  return (
    <QueryView query={query}>
      {(household) =>
        household.permissions.edit ? (
          <>
            <PageHeader title={t('surveys.edit')} detail={household.householdId} />
            <HouseholdForm key={household.revision} household={household} />
          </>
        ) : (
          <Alert kind="error">{t('errors.FORBIDDEN')}</Alert>
        )
      }
    </QueryView>
  );
}

export default function HouseholdFormPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  if (id) return <EditHousehold id={id} />;
  return (
    <>
      <PageHeader title={t('surveys.add')} detail={t('surveys.addDetail')} />
      <HouseholdForm />
    </>
  );
}
