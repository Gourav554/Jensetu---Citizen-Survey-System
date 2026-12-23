import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import UserStatusActions from '../../components/common/UserStatusActions.jsx';
import UserTable from '../../components/common/UserTable.jsx';

export default function ApprovalsPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('nav.approvals')} detail={t('approvals.detail')} />
      <UserTable
        caption={t('nav.approvals')}
        status="PENDING"
        empty={t('approvals.empty')}
        extraColumns={(reload) => [
          {
            key: 'actions',
            label: t('actions.label'),
            render: (user) => <UserStatusActions user={user} onChanged={reload} />,
          },
        ]}
      />
    </>
  );
}
