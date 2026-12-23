import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { memberToForm } from '../../utils/surveyForm.js';
import Alert from '../feedback/Alert.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import ConfirmDialog from '../ui/ConfirmDialog.jsx';
import MemberFields from './MemberFields.jsx';

const MAX_MEMBERS = 100;

// The people in a household form. errors: useForm's, keyed "members.<index>.<field>".
// onChange(members, errorKey) reports the new list and which part of it changed.
export default function MemberList({ members, errors, onChange }) {
  const { t } = useTranslation();
  const [removing, setRemoving] = useState(null);

  const bindMember = (member, index) => (name) => {
    const key = `members.${index}.${name}`;
    return {
      name: key,
      value: member[name],
      error: errors[key],
      onChange: ({ target }) =>
        onChange(
          members.map((other) => (other === member ? { ...member, [name]: target.value } : other)),
          key,
        ),
    };
  };
  const remove = (member) => onChange(members.filter((other) => other.key !== member.key));

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">{t('surveys.members')}</h2>
        <p className="text-muted">{t('surveys.membersEntered', { count: members.length })}</p>
      </div>
      {errors.members && <Alert kind="error">{t(`fieldErrors.${errors.members}`)}</Alert>}
      {members.map((member, index) => {
        const label = t('surveys.memberNumber', { number: index + 1 });
        return (
          <Card key={member.key} as="fieldset">
            <legend className="sr-only">{label}</legend>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold" aria-hidden="true">{label}</h3>
              {index > 0 && (
              <Button
                variant="secondary"
                aria-label={t('surveys.removeNamed', { name: member.fullName || label })}
                onClick={() => (member._id ? setRemoving(member) : remove(member))}
              >
                {t('surveys.remove')}
              </Button>
              )}
            </div>
            <MemberFields bind={bindMember(member, index)} isHead={index === 0} />
          </Card>
        );
      })}
      <Button
        variant="secondary"
        disabled={members.length >= MAX_MEMBERS}
        onClick={() => onChange([...members, memberToForm()])}
      >
        <Plus size={20} aria-hidden="true" />
        {t('surveys.addMember')}
      </Button>
      {removing && (
        <ConfirmDialog
          danger
          title={t('surveys.removeTitle', { name: removing.fullName })}
          detail={t('surveys.removeDetail')}
          confirmLabel={t('surveys.remove')}
          onConfirm={async () => {
            remove(removing);
            setRemoving(null);
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </section>
  );
}
