import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { homePath, useAuth } from '../../context/authContext.js';
import Alert from '../feedback/Alert.jsx';
import Loading from '../feedback/Loading.jsx';
import Button from '../ui/Button.jsx';

// Decides what to show. The API makes its own check on every request.
export default function RequireRole({ role, loginPath, children }) {
  const { t } = useTranslation();
  const { status, user, retry } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Loading />;
  if (status === 'unreachable') {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-6">
        <Alert kind="error">{t('errors.NETWORK_ERROR')}</Alert>
        <Button onClick={retry}>{t('actions.retry')}</Button>
      </div>
    );
  }
  if (!user) return <Navigate to={loginPath} replace state={{ from: location.pathname + location.search }} />;
  if (user.role !== role) return <Navigate to={homePath(user)} replace />;
  return children;
}
