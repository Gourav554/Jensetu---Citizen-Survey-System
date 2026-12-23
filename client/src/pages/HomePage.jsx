import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import ServiceStatus from '../components/common/ServiceStatus.jsx';
import Button from '../components/ui/Button.jsx';
import TextLink from '../components/ui/TextLink.jsx';
import { homePath, useAuth } from '../context/authContext.js';

const ROLES = ['ADMINISTRATOR', 'USER'];

function HomeActions() {
  const { t } = useTranslation();
  const { user } = useAuth();
  if (user) {
    return (
      <Button as={Link} to={homePath(user)}>
        {t('home.openDashboard')}
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <Button as={Link} to="/user/login">
        {t('auth.signIn.USER')}
      </Button>
      <Button as={Link} to="/user/register" variant="secondary">
        {t('auth.register')}
      </Button>
      <TextLink as={Link} to="/admin/login" className="py-2.5">
        {t('auth.signIn.ADMINISTRATOR')}
      </TextLink>
    </div>
  );
}

export default function HomePage() {
  const { t } = useTranslation();
  return (
    <>
      <title>{t('app.fullName')}</title>
      <div className="max-w-3xl">
        <div>
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t('home.title')}
          </h1>
          <p className="text-muted mt-5 max-w-prose text-lg">{t('home.intro')}</p>
          <div className="mt-7">
            <HomeActions />
          </div>
          <dl className="mt-8 space-y-5">
            {ROLES.map((role) => (
              <div key={role} className="border-brand border-l-4 pl-4">
                <dt className="text-lg font-semibold">{t(`enums.role.${role}`)}</dt>
                <dd className="text-muted">{t(`home.roles.${role}`)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="mt-12 sm:mt-16">
        <ServiceStatus />
      </div>
    </>
  );
}
