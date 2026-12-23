import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader.jsx';
import DashboardView from '../../components/dashboard/DashboardView.jsx';
import Button from '../../components/ui/Button.jsx';
import { useAuth } from '../../context/authContext.js';

export default function UserDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <>
      <PageHeader title={t('dashboard.welcome', { name: user.fullName })}>
        <Button as={Link} to="/user/citizens/new">{t('surveys.add')}</Button>
      </PageHeader>
      <DashboardView />
    </>
  );
}
