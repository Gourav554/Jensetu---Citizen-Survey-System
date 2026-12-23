import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import { AccountStatusBadge } from '../../components/common/StatusBadge.jsx';
import UserTable from '../../components/common/UserTable.jsx';
import Field from '../../components/forms/Field.jsx';

const STATUSES = ['PENDING', 'ACTIVE', 'INACTIVE', 'REJECTED'];

export default function UsersPage() {
  const { t } = useTranslation();
  // Kept in the address, so the dashboard can link to a filtered list.
  const [params, setParams] = useSearchParams();
  const status = STATUSES.find((value) => value === params.get('status')) ?? '';

  return (
    <>
      <PageHeader title={t('nav.users')} detail={t('users.listDetail')} />
      <UserTable
        caption={t('nav.users')}
        status={status}
        filter={
          <Field
            as="select"
            className="min-w-44"
            label={t('users.status')}
            value={status}
            onChange={(event) => setParams(event.target.value ? { status: event.target.value } : {})}
          >
            <option value="">{t('users.allStatuses')}</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`enums.accountStatus.${value}`)}
              </option>
            ))}
          </Field>
        }
        extraColumns={() => [
          {
            key: 'status',
            label: t('users.status'),
            render: (user) => <AccountStatusBadge status={user.status} />,
          },
        ]}
      />
    </>
  );
}
