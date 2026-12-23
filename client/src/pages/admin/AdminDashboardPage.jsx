import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import DashboardView from '../../components/dashboard/DashboardView.jsx';
import { useAuth } from '../../context/authContext.js';

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <>
      <PageHeader title={t('dashboard.welcome', { name: user.fullName })} />
      <DashboardView />
    </>
  );
}
