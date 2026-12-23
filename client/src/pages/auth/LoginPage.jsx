import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Alert from '../../components/feedback/Alert.jsx';
import Loading from '../../components/feedback/Loading.jsx';
import Field from '../../components/forms/Field.jsx';
import Form from '../../components/forms/Form.jsx';
import PasswordField from '../../components/forms/PasswordField.jsx';
import TextLink from '../../components/ui/TextLink.jsx';
import { homePath, useAuth } from '../../context/authContext.js';
import useForm from '../../hooks/useForm.js';
import { errorText } from '../../utils/format.js';
import { email, required } from '../../utils/validators.js';
import AuthCard from './AuthCard.jsx';

function destination(user, from) {
  const home = homePath(user);
  return from === home || from?.startsWith(`${home}/`) ? from : home;
}

export default function LoginPage({ role }) {
  const { t } = useTranslation();
  const { status, user, notice, login } = useAuth();
  const location = useLocation();
  const { bind, form } = useForm({
    initialValues: { email: '', password: '' },
    rules: { email, password: required },
    onSubmit: (values) => login(role, values),
  });

  if (status === 'loading') return <Loading />;
  if (user) return <Navigate to={destination(user, location.state?.from)} replace />;

  const isOfficer = role === 'USER';
  return (
    <AuthCard
      title={t(`auth.signIn.${role}`)}
      footer={
        isOfficer ? (
          <p>
            {t('auth.noAccount')} <TextLink as={Link} to="/user/register">{t('auth.register')}</TextLink>
          </p>
        ) : (
          <TextLink as={Link} to="/user/login">{t('auth.signIn.USER')}</TextLink>
        )
      }
    >
      {notice && !form.formError && <Alert>{errorText(t, { code: notice })}</Alert>}
      <Form {...form} submitLabel={t('auth.signInButton')}>
        <Field {...bind('email')} label={t('user.fields.email')} type="email" autoComplete="username" />
        <PasswordField {...bind('password')} label={t('user.fields.password')} autoComplete="current-password" />
      </Form>
    </AuthCard>
  );
}
