import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../context/toastContext.js';
import { changeStatus } from '../../services/adminService.js';
import Button from '../ui/Button.jsx';
import ConfirmDialog from '../ui/ConfirmDialog.jsx';

const ACTIONS = {
  PENDING: ['APPROVE', 'REJECT'],
  REJECTED: ['APPROVE'],
  ACTIVE: ['DEACTIVATE'],
  INACTIVE: ['ACTIVATE'],
};
const RESTRICTING = ['REJECT', 'DEACTIVATE'];

// The status changes allowed for this account, each behind a confirmation.
export default function UserStatusActions({ user, onChanged }) {
  const { t } = useTranslation();
  const notify = useToast();
  const [action, setAction] = useState(null);
  const restricts = RESTRICTING.includes(action);

  async function confirm(reason) {
    await changeStatus(user._id, { action, ...(reason && { reason }) });
    notify(t(`users.actions.${action}.done`, { name: user.fullName }));
    setAction(null);
    onChanged();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {ACTIONS[user.status].map((name) => (
        <Button
          key={name}
          variant={RESTRICTING.includes(name) ? 'secondary' : 'primary'}
          onClick={() => setAction(name)}
        >
          {t(`users.actions.${name}.label`)}
        </Button>
      ))}
      {action && (
        <ConfirmDialog
          title={t(`users.actions.${action}.title`, { name: user.fullName })}
          detail={t(`users.actions.${action}.detail`)}
          confirmLabel={t(`users.actions.${action}.label`)}
          danger={restricts}
          reason={restricts ? 'optional' : undefined}
          onConfirm={confirm}
          onClose={() => setAction(null)}
        />
      )}
    </div>
  );
}
