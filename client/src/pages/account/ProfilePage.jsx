import { useTranslation } from 'react-i18next';
import PageHeader from '../../components/common/PageHeader.jsx';
import Field from '../../components/forms/Field.jsx';
import Form from '../../components/forms/Form.jsx';
import PasswordField from '../../components/forms/PasswordField.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/authContext.js';
import { useToast } from '../../context/toastContext.js';
import useForm from '../../hooks/useForm.js';
import { changePassword } from '../../services/authService.js';
import { matches, newPassword, phone, required } from '../../utils/validators.js';

function DetailsForm() {
  const { t } = useTranslation();
  const { user, updateProfile } = useAuth();
  const notify = useToast();
  const { bind, form } = useForm({
    initialValues: { fullName: user.fullName, phone: user.phone ?? '' },
    rules: { fullName: required, phone },
    onSubmit: async (values) => {
      await updateProfile(values);
      notify(t('profile.saved'));
    },
  });
  return (
    <Form {...form} submitLabel={t('actions.save')}>
      <Field label={t('user.fields.userId')} value={user.userId} disabled />
      <Field label={t('user.fields.email')} value={user.email} hint={t('profile.emailHint')} disabled />
      <Field {...bind('fullName')} label={t('user.fields.fullName')} autoComplete="name" maxLength={100} />
      <Field {...bind('phone')} label={t('user.fields.phone')} type="tel" autoComplete="tel" hint={t('form.phoneHint')} />
    </Form>
  );
}

function PasswordForm() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const notify = useToast();
  const { bind, form } = useForm({
    initialValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    rules: { currentPassword: required, newPassword, confirmPassword: matches('newPassword') },
    onSubmit: async (values, { reset }) => {
      await changePassword(values);
      reset();
      notify(t('profile.passwordChanged'));
    },
  });
  return (
    <Form {...form} submitLabel={t('profile.changePassword')}>
      {/* Tells password managers which account this is. */}
      <input type="text" value={user.email} autoComplete="username" readOnly hidden />
      <PasswordField {...bind('currentPassword')} label={t('profile.currentPassword')} autoComplete="current-password" />
      <PasswordField
        {...bind('newPassword')}
        label={t('profile.newPassword')}
        autoComplete="new-password"
        hint={t('fieldErrors.WEAK_PASSWORD')}
      />
      <PasswordField {...bind('confirmPassword')} label={t('user.fields.confirmPassword')} autoComplete="new-password" />
    </Form>
  );
}

export default function ProfilePage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('nav.profile')} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card>
          <h2 className="mb-5 text-xl font-semibold">{t('profile.details')}</h2>
          <DetailsForm />
        </Card>
        <Card>
          <h2 className="mb-5 text-xl font-semibold">{t('profile.changePassword')}</h2>
          <PasswordForm />
        </Card>
      </div>
    </>
  );
}
