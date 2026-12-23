import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import Alert from '../../components/feedback/Alert.jsx';
import Field from '../../components/forms/Field.jsx';
import Form from '../../components/forms/Form.jsx';
import PasswordField from '../../components/forms/PasswordField.jsx';
import TextLink from '../../components/ui/TextLink.jsx';
import { homePath, useAuth } from '../../context/authContext.js';
import useForm from '../../hooks/useForm.js';
import { register } from '../../services/authService.js';
import { email, matches, newPassword, phone, required } from '../../utils/validators.js';
import AuthCard from './AuthCard.jsx';

const EMPTY = { fullName: '', email: '', phone: '', password: '', confirmPassword: '' };
const RULES = {
  fullName: required,
  email,
  phone,
  password: newPassword,
  confirmPassword: matches('password'),
};

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [registered, setRegistered] = useState(false);
  const { bind, form } = useForm({
    initialValues: EMPTY,
    rules: RULES,
    onSubmit: async (values) => {
      await register({ ...values, preferredLanguage: i18n.language });
      setRegistered(true);
    },
  });

  if (user) return <Navigate to={homePath(user)} replace />;

  const signIn = <TextLink as={Link} to="/user/login">{t('auth.signIn.USER')}</TextLink>;
  if (registered) {
    return (
      <AuthCard title={t('auth.registered.title')} footer={signIn}>
        <Alert kind="success">{t('auth.registered.detail')}</Alert>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title={t('auth.registerTitle')}
      detail={t('auth.registerDetail')}
      footer={<p>{t('auth.haveAccount')} {signIn}</p>}
    >
      <Form {...form} submitLabel={t('auth.registerButton')}>
        <Field {...bind('fullName')} label={t('user.fields.fullName')} autoComplete="name" maxLength={100} />
        <Field {...bind('email')} label={t('user.fields.email')} type="email" autoComplete="username" />
        <Field {...bind('phone')} label={t('user.fields.phone')} type="tel" autoComplete="tel" hint={t('form.phoneHint')} />
        <PasswordField
          {...bind('password')}
          label={t('user.fields.password')}
          autoComplete="new-password"
          hint={t('fieldErrors.WEAK_PASSWORD')}
        />
        <PasswordField {...bind('confirmPassword')} label={t('user.fields.confirmPassword')} autoComplete="new-password" />
      </Form>
    </AuthCard>
  );
}
