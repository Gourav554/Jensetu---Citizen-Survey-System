import { useTranslation } from 'react-i18next';
import useForm from '../../hooks/useForm.js';
import { memberToBody, memberToForm } from '../../utils/surveyForm.js';
import { required } from '../../utils/validators.js';
import Form from '../forms/Form.jsx';
import Dialog from '../ui/Dialog.jsx';
import MemberFields from './MemberFields.jsx';

const REQUIRED = ['fullName', 'age', 'gender', 'relationship', 'education', 'employmentCategory'];

// Add or edit one person. onSave receives the request body without the household revision.
export default function MemberDialog({ title, member, onSave, onClose }) {
  const { t } = useTranslation();
  const { bind, form } = useForm({
    initialValues: () => memberToForm(member),
    rules: Object.fromEntries(REQUIRED.map((name) => [name, required])),
    onSubmit: ({ _id, ...values }) => onSave(memberToBody(values)),
  });
  return (
    <Dialog title={title} onClose={() => !form.submitting && onClose()}>
      <Form {...form} submitLabel={t('actions.save')} onCancel={onClose}>
        <MemberFields bind={bind} />
      </Form>
    </Dialog>
  );
}
